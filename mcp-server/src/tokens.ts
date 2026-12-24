// Per-user MCP tokens. A user's token is derived from (a hash of) their Anthropic key, so it can be rate-limited per person,
// and it is stored only in that user's own Managed Agents vault. Format: u1.<user id>.<signature>
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

export async function userId(anthropicKey: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode("smm-user:" + anthropicKey))).slice(0, 24);
}
async function sign(secret: string, id: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode("u1." + id)));
}
export async function tokenFor(secret: string, id: string) { return `u1.${id}.${await sign(secret, id)}`; }

export function sameString(a: string, b: string) {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Returns the caller's id ("owner" for the owner token), or null if the token is not valid. */
export async function verify(token: string, ownerToken?: string, secret?: string): Promise<string | null> {
  if (ownerToken && sameString(token, ownerToken)) return "owner";
  const m = /^u1\.([a-f0-9]{24})\.([a-f0-9]{64})$/.exec(token);
  if (!m || !secret) return null;
  return sameString(m[2], await sign(secret, m[1])) ? m[1] : null;
}
