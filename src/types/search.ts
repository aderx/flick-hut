import { SearchVideoListItem } from ".";

export interface SearchAPIRes {
  searchList: SearchVideoListItem[];
  failedPlatforms?: string[];
}

export interface SearchAPIReq {
  keyword: string;
  platformCodeList: string[];
}
