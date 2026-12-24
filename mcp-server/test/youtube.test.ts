import assert from "node:assert/strict";
import { isoSeconds } from "../src/youtube.ts";
import worker from "../src/index.ts";

let n = 0;
const t = async (name: string, fn: () => unknown) => { await fn(); n++; console.log("ok -", name); };
const env = { MCP_TOKEN: "test-token-123", YOUTUBE_API_KEY: "" };
const rpc = (body: unknown, token = "test-token-123") =>
  worker.fetch(new Request("https://x/mcp", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) }), env);

await t("ISO 8601 durations", () => {
  assert.equal(isoSeconds("PT45S"), 45);
  assert.equal(isoSeconds("PT12M3S"), 723);
  assert.equal(isoSeconds("PT1H2M"), 3720);
  assert.equal(isoSeconds("P1DT1S"), 86401);
});
await t("rejects a missing or wrong token", async () => {
  assert.equal((await rpc({ jsonrpc: "2.0", id: 1, method: "ping" }, "nope")).status, 401);
});
await t("initialize negotiates a protocol version", async () => {
  const r: any = await (await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } })).json();
  assert.equal(r.result.protocolVersion, "2025-06-18");
  assert.equal(r.result.serverInfo.name, "social-insights");
  assert.ok(r.result.capabilities.tools);
});
await t("notifications get 202 with no body", async () => {
  assert.equal((await rpc({ jsonrpc: "2.0", method: "notifications/initialized" })).status, 202);
});
await t("tools/list returns 4 read-only tools", async () => {
  const r: any = await (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" })).json();
  assert.deepEqual(r.result.tools.map((x: any) => x.name), ["find_channel", "get_recent_posts", "get_post_comments", "search_topic"]);
  assert.ok(r.result.tools.every((x: any) => x.annotations.readOnlyHint && x.inputSchema.type === "object"));
});
await t("tool errors come back as isError results", async () => {
  const r: any = await (await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "find_channel", arguments: { query: "@x" } } })).json();
  assert.equal(r.result.isError, true);   // no YouTube key in tests
});
await t("unknown method is a JSON-RPC error", async () => {
  const r: any = await (await rpc({ jsonrpc: "2.0", id: 4, method: "nope" })).json();
  assert.equal(r.error.code, -32601);
});
await t("per-user tokens: valid, tampered, owner", async () => {
  const { userId, tokenFor, verify } = await import("../src/tokens.ts");
  const id = await userId("sk-ant-example-key");
  assert.match(id, /^[a-f0-9]{24}$/);
  const tok = await tokenFor("signing-secret", id);
  assert.equal(await verify(tok, "owner-tok", "signing-secret"), id);
  assert.equal(await verify(tok.slice(0, -1) + (tok.endsWith("0") ? "1" : "0"), "owner-tok", "signing-secret"), null);
  assert.equal(await verify(tok, "owner-tok", "other-secret"), null);
  assert.equal(await verify("owner-tok", "owner-tok", "signing-secret"), "owner");
  assert.notEqual(await userId("sk-ant-other-key"), id);
});
await t("a user token works on /mcp", async () => {
  const { userId, tokenFor } = await import("../src/tokens.ts");
  const tok = await tokenFor("signing-secret", await userId("sk-ant-example-key"));
  const r = await worker.fetch(new Request("https://x/mcp", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${tok}` }, body: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "ping" }) }), { ...env, MCP_SIGNING_SECRET: "signing-secret" } as any);
  assert.equal(r.status, 200);
});
await t("app rejects a bad Anthropic key without calling out", async () => {
  const r = await worker.fetch(new Request("https://x/api/start", { method: "POST", headers: { "content-type": "application/json", "x-anthropic-key": "nope" }, body: JSON.stringify({ channel: "@x" }) }), env as any);
  assert.equal(r.status, 400);
  assert.match((await r.json() as any).error, /sk-ant-/);
});
console.log(`${n} tests passed`);
