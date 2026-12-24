// Daily usage counters in Workers KV (approximate under heavy concurrency, which is fine for soft limits).
export async function bump(kv: KVNamespace | undefined, key: string, limit: number): Promise<boolean> {
  if (!kv) return true;
  const k = `lim:${new Date().toISOString().slice(0, 10)}:${key}`;
  const n = Number((await kv.get(k)) || 0);
  if (n >= limit) return false;
  await kv.put(k, String(n + 1), { expirationTtl: 2 * 86400 });
  return true;
}
export async function count(kv: KVNamespace | undefined, key: string) {
  if (!kv) return 0;
  return Number((await kv.get(`lim:${new Date().toISOString().slice(0, 10)}:${key}`)) || 0);
}
