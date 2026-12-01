import { NextResponse } from "next/server";
import { getVodList } from "@/lib/service/get-Vod-list";

export async function GET(request: Request) {
  const page = Number(new URL(request.url).searchParams.get("page") || "1");
  if (!Number.isInteger(page) || page < 1 || page > 5) {
    return NextResponse.json({ error: "页码无效" }, { status: 400 });
  }
  for (const code of ["ryzy", "yzzy", "mdzy"]) {
    try {
      const list = await getVodList(code, { pageNo: page });
      const titles = new Set<string>();
      // 首页留一个语言版本展示，搜索仍提供每个版本及其独立播放地址。
      const movies = list.filter((movie) => {
        const title = movie.vod_name
          .replace(/[（(\s]*(?:国语|粤语|普通话)(?:版)?[）)]?$/, "")
          .trim();
        const key = title + ":" + (movie.vod_year || "");
        if (titles.has(key)) return false;
        titles.add(key);
        return true;
      });
      if (movies.length)
        return NextResponse.json(
          { movies: movies.slice(0, 12), page },
          {
            headers: {
              "Cache-Control":
                "public, s-maxage=300, stale-while-revalidate=600",
            },
          }
        );
    } catch {
      // 最近更新只需一个有效片单，主源超时后依次尝试备用源。
    }
  }
  return NextResponse.json({ error: "视频源暂未返回更新" }, { status: 503 });
}
