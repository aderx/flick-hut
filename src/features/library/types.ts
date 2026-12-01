import type { SearchVideoListItem } from "@/types";

export interface LibraryMovie {
  id: string;
  videoId: number;
  platformCode: string;
  platformName: string;
  title: string;
  poster: string;
  year: string;
}
export interface LibraryEntry extends LibraryMovie {
  updatedAt: number;
  episodeIndex?: number;
  episodeName?: string;
  position?: number;
  duration?: number;
}
export type LibraryCollection = "favorites" | "history";
export interface LibraryData {
  favorites: LibraryEntry[];
  history: LibraryEntry[];
}
export function isLibraryPoster(value: string) {
  return (
    /^https?:\/\//i.test(value) || /^\/stills\/[a-z0-9-]+\.webp$/.test(value)
  );
}
export function libraryMovie(movie: SearchVideoListItem): LibraryMovie {
  return {
    id: `${movie.platformCode}:${movie.vod_id}`,
    videoId: Number(movie.vod_id),
    platformCode: movie.platformCode,
    platformName: movie.platformName,
    title: movie.vod_name,
    poster: isLibraryPoster(movie.vod_pic) ? movie.vod_pic : "",
    year: movie.vod_year || "",
  };
}
