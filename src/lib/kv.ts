import "server-only";

export async function redis<T>(command: (string | number)[]): Promise<T> {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Cloud storage is not configured");
  if (new URL(url).protocol !== "https:")
    throw new Error("Cloud storage requires HTTPS");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Cloud storage is unavailable");
  const data: { result: T; error?: string } = await response.json();
  if (data.error) throw new Error("Cloud storage command failed");
  return data.result;
}
