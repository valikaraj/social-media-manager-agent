// Runs one analysis: `npm run analyze -- @channelhandle [--budget 3]`
// Starts a Managed Agents session with an outcome (report + charts graded against a rubric), shows progress,
// approves only our read-only MCP tools, and downloads the report and charts into reports/<channel>-<date>/.
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { RUBRIC, READ_ONLY_TOOLS } from "./agent-config.ts";

const args = process.argv.slice(2);
const channel = args.find(a => !a.startsWith("--"));
const budgetUsd = Number(args[args.indexOf("--budget") + 1]) || 3;
if (!channel) { console.error('Usage: npm run analyze -- @channelhandle   (or a channel URL or name)'); process.exit(1); }
const cfgPath = new URL("../.agent.json", import.meta.url);
if (!fs.existsSync(cfgPath)) { console.error("Run `npm run setup` first."); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

const client = new Anthropic();
const sessions = client.withOptions({ maxRetries: 10 }).beta.sessions;

const session = await sessions.create({
  agent: { type: "agent", id: cfg.agent_id, version: Number(cfg.agent_version) },
  environment_id: cfg.environment_id,
  vault_ids: [cfg.vault_id],
  title: `Social media report: ${channel}`,
  budget: { type: "limit", max_list_cost: { amount: String(Math.round(budgetUsd * 100)), currency: "USD" } },
  initial_events: [{
    type: "user.define_outcome",
    description: `Analyse the YouTube channel "${channel}" with real data and write a social media report: what is working, where the content is weak and how to fix it, what the audience says, new post ideas, and a 30-day plan. Output report.md with embedded PNG charts in /mnt/session/outputs/.`,
    rubric: { type: "text", content: RUBRIC },
    max_iterations: 3,
  }],
});
console.log(`Session ${session.id} (budget $${budgetUsd})`);
console.log(`Watch it live: https://platform.claude.com/workspaces/default/agents/sessions/${session.id}\n`);

// ---------- tool approvals ----------
const rl = process.stdin.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
async function decide(e: { name: string; type: string; mcp_server_name?: string; input: unknown }): Promise<"allow" | "deny"> {
  if (e.type === "agent.mcp_tool_use" && e.mcp_server_name === "social" && READ_ONLY_TOOLS.has(e.name)) return "allow";
  if (!rl) return "deny";                                       // nobody watching: never allow an unknown call
  const a = await rl.question(`\nAllow ${e.name} ${JSON.stringify(e.input).slice(0, 300)}? [y/N] `);
  return /^y/i.test(a) ? "allow" : "deny";
}

// ---------- event loop: rebuilds from history on every (re)connect, so a dropped stream can't stall the session ----------
const seen = new Set<string>(), answered = new Set<string>();
let done = false, lastStop = "";
function show(e: any) {
  switch (e.type) {
    case "agent.message": for (const b of e.content || []) if (b.type === "text") process.stdout.write(b.text.trim() ? `\n💬 ${b.text.trim()}\n` : ""); break;
    case "agent.mcp_tool_use": console.log(`🔎 ${e.name} ${JSON.stringify(e.input).slice(0, 120)}`); break;
    case "agent.tool_use": console.log(`🛠  ${e.name}${e.name === "bash" ? ": " + String((e.input as any)?.command || "").split("\n")[0].slice(0, 100) : ""}`); break;
    case "span.outcome_evaluation_start": console.log(`\n📝 Checking draft ${e.iteration + 1} against the rubric...`); break;
    case "span.outcome_evaluation_end": console.log(`📝 Draft ${e.iteration + 1}: ${e.result}. ${String(e.explanation || "").slice(0, 400)}\n`); break;
    case "session.error": console.log(`⚠️  ${e.error?.type}: ${e.error?.message || ""}`); break;
  }
}
async function handle(e: any) {
  if (!e?.id || seen.has(e.id)) return;
  seen.add(e.id);
  show(e);
  if (e.type === "user.tool_confirmation") answered.add(e.tool_use_id);
  if ((e.type === "agent.mcp_tool_use" || e.type === "agent.tool_use") && e.evaluated_permission === "ask" && !answered.has(e.id)) {
    answered.add(e.id);
    const result = await decide(e);
    await sessions.events.send(session.id, { events: [{ type: "user.tool_confirmation", tool_use_id: e.id, result,
      ...(result === "deny" ? { deny_message: "Not allowed in this run. Use the social MCP tools and the sandbox." } : {}) }] });
  }
  if (e.type === "session.status_idle") { lastStop = e.stop_reason?.type; done = lastStop !== "requires_action"; }
  if (e.type === "session.status_running") done = false;
  if (e.type === "session.status_terminated") { done = true; lastStop = "terminated"; }
}

while (!done) {
  let stream;
  try {
    stream = await sessions.events.stream(session.id);          // open first, then read history, so nothing falls between
    for await (const e of sessions.events.list(session.id)) await handle(e);
    if (done) break;
    try { for await (const e of stream) { await handle(e); if (done) break; } }
    catch (err) { console.log(`(stream dropped, reconnecting: ${err})`); }
  } catch (err) {
    if (!(err instanceof Anthropic.APIError) || ((err.status ?? 500) < 500 && ![408, 409, 429].includes(err.status ?? 0))) throw err;
    console.log(`(connection failed, retrying: ${err.message})`);
  } finally { stream?.controller.abort(); }
  if (!done) await sleep(1000);
}
rl?.close();

// ---------- results ----------
const final = await sessions.retrieve(session.id);
console.log(`\nFinished: ${lastStop}. ${final.outcome_evaluations?.map(o => `Outcome: ${o.result}`).join(", ") || ""}`);
if (lastStop === "budget_reached") console.log(`Stopped at the $${budgetUsd} budget. Run again with --budget <dollars> for more room.`);

const slug = channel.replace(/^@/, "").replace(/[^\w-]+/g, "-").slice(0, 40) || "channel";
const outDir = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..", "reports", `${slug}-${new Date().toISOString().slice(0, 10)}`);
let files: Anthropic.Beta.Files.BetaFileMetadata[] = [];
for (let i = 0; i < 6 && !files.length; i++) {                // outputs appear a few seconds after the session goes idle
  for await (const f of client.beta.files.list({ scope_id: session.id, betas: ["managed-agents-2026-04-01"] })) if (f.downloadable) files.push(f);
  if (!files.length) await sleep(2000);
}
for (const f of files) {
  const rel = f.filename.replace(/^.*\/outputs\//, "").replace(/\.\.+/g, "_");
  // Files come back by name only: charts go to charts/, data and scripts to data/, the report and its HTML stay on top.
  const dest = path.join(outDir, rel.includes("/") ? rel : /\.png$/i.test(rel) ? path.join("charts", rel) : /^report\.(md|html)$/i.test(rel) ? rel : path.join("data", rel));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, Buffer.from(await (await client.beta.files.download(f.id)).arrayBuffer()));
}
if (files.length && fs.existsSync(path.join(outDir, "report.md"))) {
  const { renderReport } = await import("./render.ts");
  fs.writeFileSync(path.join(outDir, "report.html"), renderReport(fs.readFileSync(path.join(outDir, "report.md"), "utf8"), channel));
}
console.log(files.length ? `Saved ${files.length} files to ${outDir} (open report.html)` : "No output files were found for this session.");
