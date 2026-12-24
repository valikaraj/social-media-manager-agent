// The web app's API. Each visitor brings their own Anthropic API key (header x-anthropic-key):
// it is used for that one request to call Anthropic on their behalf and is never stored or logged.
// Everything runs in the visitor's own Anthropic account: agent, sandbox, vault and sessions, billed to them.
import Anthropic from "@anthropic-ai/sdk";
import { Buffer } from "node:buffer";
import { AGENT, RUBRIC } from "../../agent/src/agent-config.ts";
import { renderReport } from "../../agent/src/render.ts";
import { userId, tokenFor } from "./tokens.ts";
import { bump, count } from "./limits.ts";

export interface AppEnv { MCP_SIGNING_SECRET?: string; LIMITS?: KVNamespace; REPORTS_PER_USER_PER_DAY?: string; REPORTS_PER_DAY?: string; }
const APP = "social-media-manager";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const num = (v: string | undefined, d: number) => Number(v) > 0 ? Number(v) : d;
const CONFIG_VERSION = "2";   // bump when AGENT() or the environment changes, so existing users get updated

class Problem extends Error { status: number; constructor(msg: string, status = 400) { super(msg); this.status = status; } }

function clientFor(key: string) {
  if (!/^sk-ant-[\w-]{20,}$/.test(key)) throw new Problem("Please paste a valid Anthropic API key (it starts with sk-ant-).");
  return new Anthropic({ apiKey: key, maxRetries: 3 });
}
function explain(e: any): Response {
  if (e instanceof Problem) return json({ error: e.message }, e.status);
  const s = e?.status;
  if (s === 401) return json({ error: "Anthropic did not accept that API key. Check it in the Claude Console." }, 401);
  if (s === 403) return json({ error: "This API key can't use Managed Agents. Check the key's workspace permissions in the Claude Console." }, 403);
  if (s === 429) return json({ error: "Anthropic rate limit reached on your account. Wait a minute and try again." }, 429);
  if (/credit balance/i.test(String(e?.message))) return json({ error: "Your Anthropic account has no credits left. Add credits under Billing in the Claude Console." }, 402);
  console.error("app error", s, String(e?.message || e).slice(0, 300));
  return json({ error: "Something went wrong talking to Anthropic. Please try again." }, 502);
}

/** Finds or creates the environment, agent and vault in the visitor's own account. */
async function ensure(client: Anthropic, mcpUrl: string, mcpToken: string) {
  let envId = "";
  for await (const e of client.beta.environments.list()) if (e.name === APP) { envId = e.id; break; }
  if (!envId) envId = (await client.beta.environments.create({
    name: APP, config: { type: "cloud", networking: { type: "limited", allow_package_managers: true, allow_mcp_servers: true } },
  })).id;

  const def = { ...AGENT(mcpUrl), metadata: { app: APP, config: CONFIG_VERSION } };
  let agent: { id: string; version: number } | null = null;
  for await (const a of client.beta.agents.list()) {
    if ((a as any).metadata?.app !== APP) continue;
    agent = (a as any).metadata?.config === CONFIG_VERSION ? a : await client.beta.agents.update(a.id, { version: a.version, ...def });
    break;
  }
  if (!agent) agent = await client.beta.agents.create(def);

  let vaultId = "";
  for await (const v of client.beta.vaults.list()) if ((v as any).metadata?.app === APP) { vaultId = v.id; break; }
  if (!vaultId) vaultId = (await client.beta.vaults.create({ display_name: "Social Media Manager", metadata: { app: APP } })).id;
  let has = false;
  for await (const c of client.beta.vaults.credentials.list(vaultId)) if ((c as any).auth?.mcp_server_url === mcpUrl) { has = true; break; }
  if (!has) await client.beta.vaults.credentials.create(vaultId, {
    display_name: "Social Media Manager data server", auth: { type: "static_bearer", mcp_server_url: mcpUrl, token: mcpToken },
  });
  return { envId, agent, vaultId };
}

function progressLine(e: any): string | null {
  switch (e.type) {
    case "agent.mcp_tool_use": return ({ find_channel: "🔎 Looking up the channel", get_recent_posts: "📊 Pulling recent videos and their stats", get_post_comments: "💬 Reading viewer comments", search_topic: "🌍 Checking what's trending on this topic" } as Record<string, string>)[e.name] || `🔎 ${e.name}`;
    case "agent.tool_use": {
      if (e.name !== "bash") return e.name === "write" ? "✍️ Writing files" : null;
      const c = String(e.input?.command || "");
      return /pip install/.test(c) ? "📦 Installing Python tools" : /python/.test(c) ? "🐍 Crunching numbers / drawing charts in Python" : "🛠 Working in the sandbox";
    }
    case "span.outcome_evaluation_start": return `📝 Checking draft ${e.iteration + 1} against the report checklist`;
    case "span.outcome_evaluation_end": return e.result === "satisfied" ? "✅ Report passed the checklist" : e.result === "needs_revision" ? "🔁 Improving the report" : `📝 Check result: ${e.result}`;
    case "session.error": return `⚠️ ${e.error?.message || e.error?.type || "error"}`;
    default: return null;
  }
}

export async function handleApp(req: Request, env: AppEnv, url: URL): Promise<Response> {
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  const key = (req.headers.get("x-anthropic-key") || "").trim();
  const body: any = await req.json().catch(() => ({}));
  try {
    const client = clientFor(key);
    const uid = await userId(key);

    if (url.pathname === "/api/start") {
      const channel = String(body?.channel || "").trim().slice(0, 120);
      if (!channel) throw new Problem("Type a YouTube channel: an @handle, a link or a name.");
      const budget = Math.min(10, Math.max(1, Math.round(Number(body?.budget) || 3)));
      if (!env.MCP_SIGNING_SECRET) throw new Problem("The server is not set up yet.", 500);
      if ((await count(env.LIMITS, "reports:all")) >= num(env.REPORTS_PER_DAY, 20)) throw new Problem("Today's free YouTube data is used up for everyone. Please try again tomorrow.", 429);
      if (!(await bump(env.LIMITS, `reports:${uid}`, num(env.REPORTS_PER_USER_PER_DAY, 3)))) throw new Problem("You've made today's 3 reports. Please come back tomorrow.", 429);
      await bump(env.LIMITS, "reports:all", 1e9);
      const r = await ensure(client, `${url.origin}/mcp`, await tokenFor(env.MCP_SIGNING_SECRET, uid));
      const s = await client.beta.sessions.create({
        agent: { type: "agent", id: r.agent.id, version: r.agent.version },
        environment_id: r.envId, vault_ids: [r.vaultId], title: `Social media report: ${channel}`,
        metadata: { app: APP },
        budget: { type: "limit", max_list_cost: { amount: String(budget * 100), currency: "USD" } },
        initial_events: [{
          type: "user.define_outcome",
          description: `Analyse the YouTube channel ${JSON.stringify(channel)} with real data and write a social media report: what is working, where the content is weak and how to fix it, what the audience says, new post ideas, and a 30-day plan. Output report.md with embedded PNG charts in /mnt/session/outputs/.`,
          rubric: { type: "text", content: RUBRIC }, max_iterations: 3,
        }],
      });
      return json({ session_id: s.id, budget });
    }

    const sid = String(body?.session_id || "");
    if (!/^sesn_\w{10,}$/.test(sid)) throw new Problem("Unknown report.");

    if (url.pathname === "/api/status") {
      const s = await client.beta.sessions.retrieve(sid);
      const lines: string[] = [];
      let stop = "";
      for await (const e of client.beta.sessions.events.list(sid)) {
        const l = progressLine(e); if (l && lines[lines.length - 1] !== l) lines.push(l);
        if ((e as any).type === "session.status_idle") stop = (e as any).stop_reason?.type || "";
        if ((e as any).type === "session.status_running") stop = "";
      }
      const done = s.status === "terminated" || (s.status === "idle" && !!stop && stop !== "requires_action");
      return json({
        status: s.status, stop, done, lines: lines.slice(-40),
        cost: (s as any).usage?.list_cost ? Number((s as any).usage.list_cost.amount) / 100 : null,
        outcome: (s as any).outcome_evaluations?.at?.(-1)?.result || null,
      });
    }

    if (url.pathname === "/api/report") {
      const files: { id: string; filename: string }[] = [];
      for await (const f of client.beta.files.list({ scope_id: sid, betas: ["managed-agents-2026-04-01"] })) if ((f as any).downloadable) files.push(f as any);
      const name = (f: { filename: string }) => f.filename.replace(/^.*\//, "");
      const mdFile = files.find(f => name(f) === "report.md");
      if (!mdFile) throw new Problem("The report isn't ready yet. Try again in a few seconds.", 404);
      let md = await (await client.beta.files.download(mdFile.id)).text();
      for (const f of files.filter(f => /\.png$/i.test(name(f))).slice(0, 15)) {      // inline charts so the page is self-contained
        const b64 = Buffer.from(await (await client.beta.files.download(f.id)).arrayBuffer()).toString("base64");
        md = md.split(`(charts/${name(f)})`).join(`(data:image/png;base64,${b64})`).split(`(${name(f)})`).join(`(data:image/png;base64,${b64})`);
      }
      return json({ html: renderReport(md, String(body?.channel || "YouTube channel")) });
    }
    return json({ error: "Not found" }, 404);
  } catch (e) { return explain(e); }
}
