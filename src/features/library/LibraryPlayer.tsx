"use client";
import type { ReactNode } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import type { SearchVideoListItem } from "@/types";
import { useLibrary } from "./LibraryProvider";
import { libraryMovie } from "./types";

export function LibraryPlayer({
  movie,
  episode,
  onNext,
  overlay,
  actions,
}: {
  movie: SearchVideoListItem;
  episode: number;
  onNext: () => void;
  overlay: ReactNode;
  actions: ReactNode;
}) {
  const { username, history, saveHistory } = useLibrary();
  const identity = libraryMovie(movie);
  const saved = history.find((item) => item.id === identity.id);
  const source = movie.source[episode];
  if (!source) return null;
  // 旧账号继续沿用已发布的逐集缓存键，游客使用独立前缀。
  const key = username
    ? `flick-progress:${username}:${identity.id}:${episode}`
    : `flick-guest-progress:${identity.id}:${episode}`;
  return (
    <VideoPlayer
      key={key}
      progressKey={key}
      url={source.url}
      type={source.type}
      cover={movie.vod_pic}
      initialTime={saved?.episodeIndex === episode ? saved.position : undefined}
      hasNextEpisode={episode + 1 < movie.source.length}
      onNextEpisode={movie.source.length > 1 ? onNext : undefined}
      overlay={overlay}
      actions={actions}
      onProgress={(position, duration) =>
        saveHistory({
          ...identity,
          episodeIndex: episode,
          episodeName: source.name,
          position,
          duration,
          updatedAt: Date.now(),
        })
      }
    />
  );
}
