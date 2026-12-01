"use client";
import { create } from "zustand";
import type { SearchVideoListItem } from "@/types";

export interface PlaybackItem {
  platformCode: string;
  videoId: number;
  title: string;
  year?: string;
  movie?: SearchVideoListItem;
  versions?: SearchVideoListItem[];
  episode?: number;
}

export function playable(
  movie: SearchVideoListItem,
  versions?: SearchVideoListItem[]
): PlaybackItem {
  return {
    platformCode: movie.platformCode,
    videoId: movie.vod_id,
    title: movie.vod_name,
    movie,
    versions,
  };
}

interface PlaybackSession {
  items: PlaybackItem[];
  start: number;
  trigger: HTMLElement | null;
}

interface PlaybackStore {
  session: PlaybackSession | null;
  open: (
    items: PlaybackItem[],
    start: number,
    trigger?: HTMLElement | null
  ) => void;
  close: () => void;
}

export const usePlayback = create<PlaybackStore>((set) => ({
  session: null,
  open: (items, start, trigger = null) => {
    if (items[start]) set({ session: { items, start, trigger } });
  },
  close: () => set({ session: null }),
}));
