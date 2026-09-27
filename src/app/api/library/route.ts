import { NextResponse } from "next/server";
import { getSession, isSameOrigin } from "@/lib/auth";
import {
  readCollection,
  removeEntry,
  saveEntry,
  validateEntry,
} from "@/features/library/server";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  try {
    const [favorites, history] = await Promise.all([
      readCollection(user.username, "favorites"),
      readCollection(user.username, "history"),
    ]);
    return NextResponse.json(
      { favorites, history },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "云端记录暂不可用" }, { status: 503 });
  }
}
export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "请求来源无效" }, { status: 403 });
  try {
    const text = await request.text();
    if (text.length > 8192)
      return NextResponse.json({ error: "请求过大" }, { status: 413 });
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "请求格式无效" }, { status: 400 });
    }
    const { collection, action, entry: input, id } = data || {};
    if (collection !== "favorites" && collection !== "history")
      return NextResponse.json({ error: "记录类型无效" }, { status: 400 });
    if (action === "save") {
      const entry = validateEntry(input, collection);
      if (!entry)
        return NextResponse.json({ error: "记录格式无效" }, { status: 400 });
      if (!(await saveEntry(user.username, collection, entry)))
        return NextResponse.json(
          { error: "收藏已达 200 部，请先移除部分收藏" },
          { status: 409 }
        );
      return NextResponse.json({ entry });
    }
    if (
      action === "remove" &&
      typeof id === "string" &&
      /^[\w-]+:\d+$/.test(id)
    )
      await removeEntry(user.username, collection, id);
    else if (action === "clear" && collection === "history")
      await removeEntry(user.username, collection);
    else return NextResponse.json({ error: "操作无效" }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "同步失败，请稍后重试" },
      { status: 503 }
    );
  }
}
