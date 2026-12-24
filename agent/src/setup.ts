// One-time setup (safe to re-run): creates or updates the environment, the agent and the vault that holds the MCP token.
// Needs ANTHROPIC_API_KEY (or `ant auth login`), MCP_URL and MCP_TOKEN. Writes the ids to agent/.agent.json (not secret).
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import { AGENT } from "./agent-config.ts";

const CONFIG = new URL("../.agent.json", import.meta.url);
const mcpUrl = process.env.MCP_URL, mcpToken = process.env.MCP_TOKEN;
if (!mcpUrl || !mcpToken) { console.error("Set MCP_URL and MCP_TOKEN first (see README)."); process.exit(1); }

const client = new Anthropic();
const saved: Record<string, string> = fs.existsSync(CONFIG) ? JSON.parse(fs.readFileSync(CONFIG, "utf8")) : {};

// Sandbox: no open internet. Package installs (pip) and our MCP server only.
if (!saved.environment_id) {
  const env = await client.beta.environments.create({
    name: "social-insights",
    config: { type: "cloud", networking: { type: "limited", allow_package_managers: true, allow_mcp_servers: true } },
  });
  saved.environment_id = env.id;
  console.log("Created environment", env.id);
}

if (!saved.agent_id) {
  const agent = await client.beta.agents.create(AGENT(mcpUrl));
  saved.agent_id = agent.id; saved.agent_version = String(agent.version);
  console.log("Created agent", agent.id, "version", agent.version);
} else {
  const current = await client.beta.agents.retrieve(saved.agent_id);
  const agent = await client.beta.agents.update(saved.agent_id, { version: current.version, ...AGENT(mcpUrl) });
  saved.agent_version = String(agent.version);
  console.log("Updated agent", agent.id, "now version", agent.version);
}

// The MCP token lives in a vault: Anthropic adds it to requests to MCP_URL; the sandbox never sees it.
if (!saved.vault_id) {
  saved.vault_id = (await client.beta.vaults.create({ display_name: "social-insights" })).id;
  console.log("Created vault", saved.vault_id);
}
let hasCredential = false;
for await (const c of client.beta.vaults.credentials.list(saved.vault_id)) if ((c as any).auth?.mcp_server_url === mcpUrl) hasCredential = true;
if (!hasCredential) {
  await client.beta.vaults.credentials.create(saved.vault_id, {
    display_name: "Social Insights MCP token",
    auth: { type: "static_bearer", mcp_server_url: mcpUrl, token: mcpToken },
  });
  console.log("Stored the MCP token for", mcpUrl);
}

fs.writeFileSync(CONFIG, JSON.stringify(saved, null, 2) + "\n");
console.log("Saved ids to agent/.agent.json. Next: npm run analyze -- @channelhandle");
