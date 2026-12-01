import type { VodDetailListItem } from "./vod-detail";

export interface SearchVideoSourceItem {
  name: string;
  url: string;
  type?: "m3u8";
}

export interface SearchVideoListItem extends Partial<VodDetailListItem> {
  vod_id: number;
  vod_name: string;
  vod_pic: string;
  platformName: string;
  platformCode: string;
  source: SearchVideoSourceItem[];
}
