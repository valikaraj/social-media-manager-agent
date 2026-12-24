// Social Insights MCP server: a remote MCP server (Streamable HTTP, JSON responses) on Cloudflare Workers.
// Exposes read-only tools over real public social media data. YouTube today; Instagram can be added as another Provider.
import { YouTube } from "./youtube.ts";
import type { Provider, Video } from "./types.ts";
import { verify } from "./tokens.ts";
import { bump } from "./limits.ts";
import { handleApp, type AppEnv } from "./app.ts";

export interface Env extends AppEnv { YOUTUBE_API_KEY?: string; MCP_TOKEN?: string; ASSETS?: Fetcher; }

const SERVER = { name: "social-insights", version: "1.0.0" };
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26"];

const platformArg = { platform: { type: "string", enum: ["youtube"], default: "youtube", description: "Which platform. Only youtube for now." } };
const TOOLS = [
  {
    name: "find_channel",
    description: "Look up a creator's channel and its totals (followers, total views, number of posts). Accepts an @handle, a channel URL, a channel id, or a name.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "@handle, channel URL, channel id, or channel name" }, ...platformArg }, required: ["query"], additionalProperties: false },
  },
  {
    name: "get_recent_posts",
    description: "Get a channel's most recent videos with views, likes, comments, length, format (short/long), post day and hour (UTC), views per day since posting and engagement rate (likes+comments per 100 views). Also returns summary stats: medians, by format, by weekday, and the 5 strongest and weakest posts by views per day.",
    inputSchema: { type: "object", properties: { channel_id: { type: "string", description: "Channel id from find_channel" }, max: { type: "integer", minimum: 5, maximum: 200, default: 50 }, ...platformArg }, required: ["channel_id"], additionalProperties: false },
  },
  {
    name: "get_post_comments",
    description: "Get the most relevant top-level comments on one video (text and likes), to learn what viewers liked, asked for or complained about.",
    inputSchema: { type: "object", properties: { video_id: { type: "string" }, max: { type: "integer", minimum: 5, maximum: 100, default: 40 }, ...platformArg }, required: ["video_id"], additionalProperties: false },
  },
  {
    name: "search_topic",
    description: "Find the most viewed recent videos on a topic across the platform (any creator), to spot trends and content ideas. Costs more of the daily data limit, so use it at most 3 times per report.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, days: { type: "integer", minimum: 1, maximum: 365, default: 90 }, max: { type: "integer", minimum: 5, maximum: 25, default: 15 }, ...platformArg }, required: ["query"], additionalProperties: false },
  },
].map(t => ({ ...t, annotations: { readOnlyHint: true, openWorldHint: true } }));

const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
function summarize(v: Video[]) {
  const group = (key: (x: Video) => string) => {
    const g: Record<string, Video[]> = {};
    for (const x of v) (g[key(x)] ||= []).push(x);
    return Object.fromEntries(Object.entries(g).map(([k, xs]) => [k, { posts: xs.length, median_views: median(xs.map(x => x.views)), median_views_per_day: median(xs.map(x => x.views_per_day)), median_engagement_rate: median(xs.map(x => x.engagement_rate * 100)) / 100 }]));
  };
  const byVpd = [...v].sort((a, b) => b.views_per_day - a.views_per_day);
  const pick = (x: Video) => ({ id: x.id, title: x.title, views: x.views, views_per_day: x.views_per_day, engagement_rate: x.engagement_rate, format: x.format });
  const dates = v.map(x => Date.parse(x.published_at)).sort((a, b) => a - b);
  const span = dates.length > 1 ? (dates[dates.length - 1] - dates[0]) / 864e5 : 0;
  return {
    posts: v.length, median_views: median(v.map(x => x.views)), median_views_per_day: median(v.map(x => x.views_per_day)),
    median_engagement_rate: median(v.map(x => x.engagement_rate * 100)) / 100,
    posts_per_week: span ? Number((v.length / span * 7).toFixed(1)) : null,
    by_format: group(x => x.format), by_weekday_utc: group(x => x.weekday_utc),
    strongest: byVpd.slice(0, 5).map(pick), weakest: byVpd.slice(-5).reverse().map(pick),
  };
}

function provider(env: Env, platform = "youtube"): Provider {
  if (platform !== "youtube") throw new Error(`Platform "${platform}" is not supported yet.`);
  if (!env.YOUTUBE_API_KEY) throw new Error("The server has no YOUTUBE_API_KEY set.");
  return new YouTube(env.YOUTUBE_API_KEY);
}
const clamp = (n: unknown, lo: number, hi: number, d: number) => Number.isFinite(Number(n)) ? Math.min(hi, Math.max(lo, Math.round(Number(n)))) : d;

async function callTool(env: Env, name: string, a: any, uid: string) {
  if (uid !== "owner") {                                   // per-person daily limits protect the shared YouTube quota
    if (!(await bump(env.LIMITS, `calls:${uid}`, 150))) throw new Error("Daily data limit for your account is reached. Try again tomorrow.");
    if (name === "search_topic" && !(await bump(env.LIMITS, `search:${uid}`, 12))) throw new Error("Daily topic-search limit reached. Continue with the channel's own data.");
  }
  const p = provider(env, a?.platform);
  const str = (k: string) => { const s = String(a?.[k] ?? "").trim(); if (!s || s.length > 300) throw new Error(`"${k}" is required.`); return s; };
  switch (name) {
    case "find_channel": { const c = await p.findChannel(str("query")); delete c.uploads_id; return c; }
    case "get_recent_posts": { const v = await p.recentVideos(str("channel_id"), clamp(a.max, 5, 200, 50)); return { summary: summarize(v), posts: v }; }
    case "get_post_comments": return { video_id: str("video_id"), comments: await p.comments(str("video_id"), clamp(a.max, 5, 100, 40)) };
    case "search_topic": return { query: str("query"), videos: await p.searchTopic(str("query"), clamp(a.max, 5, 25, 15), clamp(a.days, 1, 365, 90)) };
    default: throw Object.assign(new Error(`Unknown tool: ${name}`), { code: -32602 });
  }
}

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: any };
async function handle(env: Env, m: Rpc, uid: string) {
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id: m.id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: m.id ?? null, error: { code, message } });
  switch (m.method) {
    case "initialize": {
      const asked = m.params?.protocolVersion;
      return ok({
        protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } }, serverInfo: SERVER,
        instructions: "Read-only public social media data. Start with find_channel, then get_recent_posts; use get_post_comments on the strongest and weakest posts; use search_topic sparingly for trend ideas.",
      });
    }
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      try {
        const data = await callTool(env, String(m.params?.name), m.params?.arguments || {}, uid);
        return ok({ content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data, isError: false });
      } catch (e: any) {
        if (e?.code === -32602) return err(-32602, e.message);
        return ok({ content: [{ type: "text", text: e?.message || "Tool failed." }], isError: true });  // tool errors go back to the model
      }
    }
    default:
      if (m.method?.startsWith("notifications/")) return null;
      return err(-32601, `Method not found: ${m.method}`);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) return handleApp(req, env, url);
    if (url.pathname !== "/mcp") return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
    const uid = await verify((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), env.MCP_TOKEN, env.MCP_SIGNING_SECRET);
    if (!uid) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "content-type": "application/json", "www-authenticate": 'Bearer realm="social-insights"' } });
    if (req.method === "GET" || req.method === "DELETE") return new Response(null, { status: 405, headers: { allow: "POST" } }); // no server-initiated stream; stateless
    if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
    let body: any;
    try { body = await req.json(); } catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 }); }
    const msgs: Rpc[] = Array.isArray(body) ? body : [body];
    const out = (await Promise.all(msgs.map(m => handle(env, m, uid)))).filter(Boolean);
    if (!out.length) return new Response(null, { status: 202 });                 // only notifications
    return Response.json(Array.isArray(body) ? out : out[0]);
  },
} satisfies ExportedHandler<Env>;
