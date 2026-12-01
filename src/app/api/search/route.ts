import type { SearchVideoListItem } from "@/types";
import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth";
import { getConfig } from "@/lib/service/config";
import { getVodList } from "@/lib/service/get-Vod-list";
import { findOpenFilms, openPlatform } from "@/features/discover/open-films";

export async function POST(request: Request) {
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "请求来源无效" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const keyword = typeof body?.keyword === "string" ? body.keyword.trim() : "";
  if (!keyword || keyword.length > 100)
    return NextResponse.json(
      { error: "请输入 1 至 100 字的片名" },
      { status: 400 }
    );
  const selected: unknown = body.platformCodeList ?? [];
  if (
    !Array.isArray(selected) ||
    !selected.every((code) => typeof code === "string")
  ) {
    return NextResponse.json({ error: "平台列表无效" }, { status: 400 });
  }

  const codes = new Set(
    selected.map((code) => (code === "lzzy" ? "lzzyz" : code))
  );
  const platforms = getConfig().platformList.filter((item) =>
    codes.size ? codes.has(item.code) : !item.manualOnly
  );
  const includeOpen = !codes.size || codes.has(openPlatform.code);
  if (!platforms.length && !includeOpen)
    return NextResponse.json({ error: "平台码无效" }, { status: 400 });
  const searchList: SearchVideoListItem[] = includeOpen
    ? findOpenFilms(keyword)
    : [];
  const batches = await Promise.allSettled(
    platforms.map((p) => getVodList(p.code, { keyword }))
  );
  const failedPlatforms: string[] = [];
  batches.forEach((result, index) => {
    if (result.status === "fulfilled") searchList.push(...result.value);
    else failedPlatforms.push(platforms[index].name);
  });
  if (
    platforms.length &&
    failedPlatforms.length === platforms.length &&
    !searchList.length
  ) {
    return NextResponse.json(
      { error: "所选视频源暂时无法连接" },
      { status: 502 }
    );
  }
  return NextResponse.json({ searchList, failedPlatforms });
}
