import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  isSameOrigin,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  verifyCredentials,
} from "@/lib/auth";
import { redis } from "@/lib/kv";

export async function POST(request: Request) {
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "请求来源无效" }, { status: 403 });
  try {
    const text = await request.text();
    if (text.length > 4096)
      return NextResponse.json({ error: "请求过大" }, { status: 413 });
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "请求格式无效" }, { status: 400 });
    }
    const { username, password } = (data || {}) as Record<string, unknown>;
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      username.length > 32 ||
      password.length < 1 ||
      password.length > 256
    )
      return NextResponse.json({ error: "请输入账号和密码" }, { status: 400 });
    // 在 Vercel 使用平台覆盖的来源 IP；限流状态放在 KV，覆盖多个函数实例。
    const ip = process.env.VERCEL
      ? request.headers.get("x-vercel-forwarded-for") || "unknown"
      : "local";
    const key = `flick:login:${createHash("sha256").update(ip).digest("hex")}`;
    const attempts = await redis<number>([
      "EVAL",
      "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],900) end; return n",
      1,
      key,
    ]);
    if (attempts > 20)
      return NextResponse.json(
        { error: "尝试次数过多，请 15 分钟后重试" },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    const account = await verifyCredentials(username.trim(), password);
    if (!account)
      return NextResponse.json({ error: "账号或密码不正确" }, { status: 401 });
    const response = NextResponse.json({
      user: { username: account.username },
    });
    response.cookies.set(SESSION_COOKIE, createSessionToken(account), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json(
      { error: "登录服务暂不可用，请联系站长" },
      { status: 503 }
    );
  }
}
