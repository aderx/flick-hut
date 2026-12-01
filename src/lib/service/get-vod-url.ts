export interface GetVodUrlParams {
  urlType?: "list" | "detail";
  typeId?: string;
  pageNo?: number;
  keyword?: string;
  hour?: number;
  idList?: number[];
}

export function getVodUrl(base: string, params: GetVodUrlParams = {}) {
  const url = new URL(base);
  url.searchParams.set("ac", params.urlType || "detail");
  if (params.idList?.length)
    url.searchParams.set("ids", params.idList.join(","));
  if (params.typeId) url.searchParams.set("t", params.typeId);
  if (params.pageNo) url.searchParams.set("pg", String(params.pageNo));
  if (params.keyword) url.searchParams.set("wd", params.keyword);
  if (params.hour) url.searchParams.set("h", String(params.hour));
  return url.toString();
}
