import "server-only";
import { createHash, createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "flick-session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
interface Account {
  username: string;
  passwordHash: string;
}
export interface SessionUser {
  username: string;
}
const derive = promisify(scrypt);
const HASH_PATTERN = /^[a-f0-9]{32}:[a-f0-9]{128}$/;

function accounts(): Account[] {
  const users: unknown = JSON.parse(process.env.FLICK_USERS || "[]");
  if (
    !Array.isArray(users) ||
    users.length === 0 ||
    users.some(
      (user) =>
        !user ||
        typeof user.username !== "string" ||
        !/^[a-zA-Z0-9_.-]{1,32}$/.test(user.username) ||
        typeof user.passwordHash !== "string" ||
        !HASH_PATTERN.test(user.passwordHash)
    )
  )
    throw new Error("Account configuration is invalid");
  if (new Set(users.map((user) => user.username)).size !== users.length)
    throw new Error("Duplicate accounts");
  return users;
}
function secret() {
  const value = process.env.FLICK_SESSION_SECRET;
  if (!value || value.length < 32)
    throw new Error("Session secret is not configured");
  return value;
}
const revision = (account: Account) =>
  createHash("sha256").update(account.passwordHash).digest("hex").slice(0, 24);

export async function verifyCredentials(
  username: string,
  password: string
): Promise<Account | null> {
  secret();
  const account = accounts().find((item) => item.username === username);
  // 不存在的账号也执行同等成本的密码派生，统一返回登录失败。
  const hash = account?.passwordHash || `${"0".repeat(32)}:${"0".repeat(128)}`;
  const [salt, expected] = hash.split(":");
  const actual = (await derive(password, salt, 64)) as Buffer;
  const matches = timingSafeEqual(actual, Buffer.from(expected, "hex"));
  return matches && account ? account : null;
}
export function createSessionToken(account: Account, now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: account.username,
      rev: revision(account),
      exp: Math.floor(now / 1000) + SESSION_MAX_AGE,
    })
  ).toString("base64url");
  const signature = createHmac("sha256", secret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}
export function verifySessionToken(
  token: string | undefined,
  now = Date.now()
): SessionUser | null {
  try {
    if (!token || token.length > 2048) return null;
    const parts = token.split(".");
    if (parts.length !== 2 || !/^[\w-]+$/.test(parts[1])) return null;
    const expected = createHmac("sha256", secret()).update(parts[0]).digest();
    const signature = Buffer.from(parts[1], "base64url");
    if (
      signature.length !== expected.length ||
      !timingSafeEqual(signature, expected)
    )
      return null;
    const payload = JSON.parse(
      Buffer.from(parts[0], "base64url").toString("utf8")
    );
    if (!Number.isFinite(payload.exp) || payload.exp <= Math.floor(now / 1000))
      return null;
    const account = accounts().find((item) => item.username === payload.sub);
    return account && payload.rev === revision(account)
      ? { username: account.username }
      : null;
  } catch {
    return null;
  }
}
export async function getSession() {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}
export async function requireUser() {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}
export function isSameOrigin(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (!origin) return false;
    const source = new URL(origin);
    // Next.js 本地路由的内部 URL 可能使用 localhost，浏览器实际访问 Host 才是同源边界。
    const host = request.headers.get("host") || new URL(request.url).host;
    return (
      ["https:", "http:"].includes(source.protocol) &&
      source.origin === origin &&
      source.host === host
    );
  } catch {
    return false;
  }
}
