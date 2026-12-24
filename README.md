# Social Media Manager agent

An AI agent that pulls **real YouTube data**, makes charts, and writes a report: what's working, **where your content is weak and how to fix it**, what your audience says, new post ideas and a 30-day plan.

**[Try it live](https://social-media-manager.parent-planner.workers.dev)** with your own Anthropic API key, or **[see an example report](https://social-media-manager.parent-planner.workers.dev/example/)** (TED-Ed, built from live data).

**Bring your own key:** the web app never stores or logs the visitor's Anthropic key. It is used per request to create the agent, sandbox and vault in the visitor's own account, so every report is billed to them and capped by a spending limit they choose. Each visitor gets a personal MCP token (an HMAC of a hash of their key), so the shared YouTube quota can be rate-limited per person.

It has two parts:

| Part | What it is |
|---|---|
| [`mcp-server/`](mcp-server) | The web app (bring-your-own-key) and a remote **MCP server** (Model Context Protocol, Streamable HTTP) on Cloudflare Workers. Read-only tools over the YouTube Data API: `find_channel`, `get_recent_posts`, `get_post_comments`, `search_topic`. Platform-neutral types, so Instagram can be added as a second provider. |
| [`agent/`](agent) | A **Claude Managed Agent** (Anthropic runs the agent loop and a sandbox). It calls the MCP server, does the maths and charts in Python inside its sandbox, and writes `report.md`. The run is an **outcome**: a separate grader checks the report against a rubric and the agent revises until it passes. |

```
you ──> npm run analyze -- @channel
          │
          ▼
   Claude Managed Agent  ── MCP (bearer token from a vault) ──>  social-insights MCP server ──> YouTube Data API
   (sandbox: Python, pandas, matplotlib)                          (Cloudflare Worker)
          │
          ▼
   report.md + charts/*.png  ──>  reports/<channel>-<date>/
```

## Why it's built this way

- **Numbers come from data, not the model.** The agent saves raw tool results and computes every figure in Python; the rubric fails any report with numbers that aren't in the data.
- **Fair comparisons.** Posts are judged by views per day since posting and engagement rate (likes + comments per 100 views), so old and new posts can be compared.
- **Secrets never reach the model or sandbox.** The MCP token is stored in a Managed Agents vault and added by Anthropic's proxy; the YouTube key lives only in the Worker. The sandbox has no open internet: only package installs and the MCP server.
- **Safe tool use.** The MCP server is read-only. Its calls default to "ask"; the client approves only the four known read-only tools and asks a person (or denies, when nobody is watching) for anything else. Comments and titles are treated as data, not instructions.
- **Cost control.** Every run has a hard session budget (default $3), and `search_topic` (100 YouTube quota units) is limited to 3 calls per report.

## Run it

You need Node.js 22+, a Cloudflare account, an Anthropic API key and a YouTube Data API v3 key.

```bash
# 1. MCP server
cd mcp-server && npm install && npm test
npx wrangler deploy
npx wrangler secret put YOUTUBE_API_KEY
npx wrangler secret put MCP_TOKEN          # any long random string

# 2. Agent (one-time setup: environment, agent, vault)
cd ../agent && npm install
export ANTHROPIC_API_KEY=...  MCP_URL=https://<your-worker>.workers.dev/mcp  MCP_TOKEN=...
npm run setup

# 3. Analyse a channel
npm run analyze -- @TEDEd --budget 3
```

The report and charts are saved to `agent/reports/<channel>-<date>/`. You can also connect the MCP server to Claude Desktop or Claude Code as a custom connector (URL + bearer token).

## Example

See [`examples/`](examples) for a full report generated from live data.

## Roadmap

- Instagram provider (Graph API, for Business/Creator accounts)
- Scheduled weekly reports
