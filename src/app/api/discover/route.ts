import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getConfig } from "@/lib/service/config";
import { parseVodData } from "@/lib/service/parse-vod-data";

export async function GET(request: Request) {
  if (!(await getSession()))
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const page = Number(new URL(request.url).searchParams.get("page") || "1");
  if (!Number.isInteger(page) || page < 1 || page > 5)
    return NextResponse.json({ error: "页码无效" }, { status: 400 });

  // 首页使用资源平台的更新列表；主源不可用时切换备用源，不伪装成热门榜单。
  const sources = ["ryzy", "bfzy"].flatMap((code) => {
    const source = getConfig().platformList.find((item) => item.code === code);
    return source ? [source] : [];
  });
  for (const source of sources) {
    try {
      const url = new URL(source.url);
      url.searchParams.set("ac", "detail");
      url.searchParams.set("pg", String(page));
      const response = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 300 },
      });
      if (!response.ok) continue;
      const data = await response.json();
      if (data.code !== 1 || !Array.isArray(data.list)) continue;
      const movies = parseVodData(source.name, source.code, data.list)
        .filter((item) => item.vod_name && item.vod_id)
        .slice(0, 20);
      if (movies.length)
        return NextResponse.json(
          { movies, page, sourceName: source.name },
          { headers: { "Cache-Control": "private, no-store" } }
        );
    } catch {
      // 单个资源站超时不阻断首页，继续尝试备用源。
    }
  }
  return NextResponse.json({ error: "推荐暂时不可用" }, { status: 503 });
}
