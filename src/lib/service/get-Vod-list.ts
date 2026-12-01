import { getConfig } from "./config";
import { getVodUrl, type GetVodUrlParams } from "./get-vod-url";
import { parseVodData } from "./parse-vod-data";

export async function getVodList(code: string, params: GetVodUrlParams) {
  const { timeout = 5, platformList } = getConfig();
  // 老收藏里两种量子平台码都存在；查询走同一个地址，返回保留原片库 ID。
  const platform = platformList.find(
    (item) => item.code === (code === "lzzy" ? "lzzyz" : code)
  );
  if (!platform) throw new Error("平台码无效");
  const response = await fetch(getVodUrl(platform.url, params), {
    signal: AbortSignal.timeout(timeout * 1000),
    ...(params.keyword
      ? { cache: "no-store" as const }
      : { next: { revalidate: 300 } }),
  });
  if (!response.ok) throw new Error("资源平台暂不可用");
  const data = await response.json();
  if (Number(data?.code) !== 1 || !Array.isArray(data.list))
    throw new Error("资源平台返回了无效的片单");
  return parseVodData(platform.name, code, data.list);
}
