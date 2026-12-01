import type { SearchVideoListItem, SearchVideoSourceItem } from "@/types";
import type { VodDetailListItem } from "@/types/vod-detail";

function playableGroup(group: string, label: string) {
  const episodes: SearchVideoSourceItem[] = [];
  for (const item of group.split("#")) {
    const split = item.indexOf("$");
    const address = (split < 0 ? item : item.slice(split + 1)).trim();
    if (!/^https?:\/\//i.test(address)) continue;
    const name = (split < 0 ? "" : item.slice(0, split).trim()) || "正片";
    let path: string;
    try {
      path = new URL(address).pathname;
    } catch {
      continue;
    }
    const isHls = /\.m3u8$/i.test(path);
    const isFile = /\.(?:mp4|m4v|webm|mov|ogv)$/i.test(path);
    // 有些 HLS 线路通过无扩展名的签名地址发片，网页解析线路不能直接交给播放器。
    if (
      isHls ||
      isFile ||
      (/m3u8|hls/i.test(label) && !/\.html?$/i.test(path))
    ) {
      episodes.push(
        isFile ? { name, url: address } : { name, url: address, type: "m3u8" }
      );
    }
  }
  return episodes;
}

export function parseVodData(
  name: string,
  code: string,
  rows: VodDetailListItem[]
): SearchVideoListItem[] {
  const results: SearchVideoListItem[] = [];
  const seen = new Set<number>();
  for (const row of rows) {
    const id = Number(row?.vod_id);
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !row.vod_name ||
      seen.has(id) ||
      typeof row.vod_play_url !== "string"
    )
      continue;
    const labels = (row.vod_play_from || "").split("$$$");
    const groups = row.vod_play_url
      .split("$$$")
      .map((group, i) => playableGroup(group, labels[i] || ""));
    // 每组是同一部影片的一套选集，选择可播集最全的一组，保持它自己的集序。
    const source = groups.reduce(
      (best, group) => (group.length > best.length ? group : best),
      [] as SearchVideoSourceItem[]
    );
    if (!source.length) continue;
    seen.add(id);
    results.push({
      ...row,
      vod_id: id,
      vod_pic: row.vod_pic || "",
      platformName: name,
      platformCode: code,
      source,
    });
  }
  return results;
}
