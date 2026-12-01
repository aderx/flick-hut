"use client";
import { useEffect, useState } from "react";
import { openPlatform } from "@/features/discover/open-films";
import { groupResults } from "@/features/search/group-results";
import type { SearchVideoListItem } from "@/types";
import type { SearchAPIRes } from "@/types/search";
import type { PlaybackItem } from "./playback";

const normalize = (value: string) =>
  value.normalize("NFKC").trim().toLowerCase();
// 旧片库的量子平台码与当前平台指向同一地址，列表沿用旧记录的版本。
const platformKey = (code: string) => (code === "lzzy" ? "lzzyz" : code);
const sameVersion = (a: SearchVideoListItem, b: SearchVideoListItem) =>
  platformKey(a.platformCode) === platformKey(b.platformCode) &&
  a.vod_id === b.vod_id;

export function usePlaybackVersions(
  target: PlaybackItem,
  original: SearchVideoListItem | undefined,
  title: string,
  year: string,
  requested: boolean
) {
  const [found, setFound] = useState<SearchVideoListItem[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle"
  );
  const [attempt, setAttempt] = useState(0);
  const grouped = target.versions;
  useEffect(() => {
    if (
      !requested ||
      !title ||
      target.platformCode === openPlatform.code ||
      (grouped && grouped.length > 1)
    )
      return;
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 19000);
    setStatus("loading");
    async function lookup() {
      try {
        const response = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ keyword: title }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const { searchList, failedPlatforms }: SearchAPIRes =
          await response.json();
        const matches = searchList.filter(
          (row) =>
            row.source?.length && normalize(row.vod_name) === normalize(title)
        );
        let versions: SearchVideoListItem[] = [];
        if (original) {
          const groups = groupResults(
            [original, ...matches.filter((row) => !sameVersion(row, original))],
            title
          );
          versions =
            groups.find((group) => group.versions.includes(original))
              ?.versions || [];
        } else {
          // 历史片源已停用时，只在同名候选能确定为同一部作品时提供切换。
          const groups = groupResults(
            matches.filter((row) => !year || String(row.vod_year) === year),
            title
          );
          if (groups.length === 1) versions = groups[0].versions;
        }
        if (active) {
          setFound(versions);
          setStatus(
            failedPlatforms?.length &&
              !versions.some((row) => !original || !sameVersion(row, original))
              ? "error"
              : "ready"
          );
        }
      } catch {
        if (active) setStatus("error");
      } finally {
        window.clearTimeout(timer);
      }
    }
    void lookup();
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [requested, original, title, year, target.platformCode, grouped, attempt]);

  const known = grouped?.length ? grouped : [];
  const versions = [...(original ? [original] : []), ...known, ...found].filter(
    (row, i, all) => all.findIndex((item) => sameVersion(item, row)) === i
  );
  return { versions, status, retry: () => setAttempt((n) => n + 1) };
}
