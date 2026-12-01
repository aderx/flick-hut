"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { usePlayback } from "@/features/playback/playback";

export function LinkedPlayback() {
  const params = useSearchParams();
  const open = usePlayback((state) => state.open);
  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("watch");
    const id = Number(url.searchParams.get("id"));
    if (!code || !Number.isSafeInteger(id) || id < 1) return;
    const raw = url.searchParams.get("p");
    const episode = raw !== null && /^\d+$/.test(raw) ? Number(raw) : undefined;
    // 老书签在首页打开同一个播放器，关闭后刷新首页也不会再次弹出。
    for (const key of ["watch", "id", "p"]) url.searchParams.delete(key);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    open([{ platformCode: code, videoId: id, title: "", episode }], 0);
  }, [params, open]);
  return null;
}
