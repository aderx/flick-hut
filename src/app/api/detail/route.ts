import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth";
import { getConfig } from "@/lib/service/config";
import { getVodList } from "@/lib/service/get-Vod-list";
import { openFilms, openPlatform } from "@/features/discover/open-films";

export async function POST(request: Request) {
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "请求来源无效" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const code = body?.platformCode;
  const id = Number(body?.videoId);
  if (typeof code !== "string" || !Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "影片链接无效" }, { status: 400 });
  }
  if (
    code !== openPlatform.code &&
    !getConfig().platformList.some(
      (p) => p.code === (code === "lzzy" ? "lzzyz" : code)
    )
  ) {
    return NextResponse.json({ error: "平台码无效" }, { status: 400 });
  }
  try {
    const list =
      code === openPlatform.code
        ? openFilms
        : await getVodList(code, { idList: [id] });
    const videoInfo = list.find((item) => item.vod_id === id);
    return videoInfo
      ? NextResponse.json({ videoInfo })
      : NextResponse.json({ error: "该版本暂无可播放内容" }, { status: 404 });
  } catch {
    return NextResponse.json(
      { error: "资源平台暂时无法连接" },
      { status: 502 }
    );
  }
}
