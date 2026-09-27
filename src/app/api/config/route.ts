import { getConfig } from "@/lib/service/config";
import { getSession } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await getSession()))
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  try {
    const { platformList } = getConfig();
    return NextResponse.json(
      { platformList: platformList.map(({ name, code }) => ({ name, code })) },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "资源配置不可用" }, { status: 503 });
  }
}
// 平台配置随部署发布；网站不提供运行时改写配置的入口。
