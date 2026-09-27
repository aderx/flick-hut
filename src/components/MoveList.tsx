"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDownWideNarrow, Film, SearchX } from "lucide-react";
import { SearchVideoListItem } from "@/types";
import ResultCard from "./ResultCard";
import { VideoPreview } from "@/features/search/VideoPreview";

interface MoveListProps {
  movies?: SearchVideoListItem[];
  isLoading: boolean;
  keyword: string;
}

export function MoveList({ movies, isLoading, keyword }: MoveListProps) {
  const [preview, setPreview] = useState<SearchVideoListItem | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [platform, setPlatform] = useState("");
  const [sort, setSort] = useState("default");
  const platforms = useMemo(
    () =>
      Array.from(
        new Map(
          (movies || []).map((item) => [item.platformCode, item.platformName])
        )
      ),
    [movies]
  );
  const visible = useMemo(() => {
    const list = (movies || []).filter(
      (item) =>
        item.source?.length && (!platform || item.platformCode === platform)
    );
    if (sort === "year")
      list.sort(
        (a, b) => (Number(b.vod_year) || 0) - (Number(a.vod_year) || 0)
      );
    return list;
  }, [movies, platform, sort]);

  if (isLoading)
    return (
      <section aria-busy="true" aria-label="搜索结果" className="mt-12">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="motion-safe:animate-pulse">
              <div className="aspect-[2/3] rounded-xl bg-white/5" />
              <div className="mt-4 h-3 w-3/4 rounded bg-white/5" />
              <div className="mt-3 h-2 w-1/2 rounded bg-white/5" />
            </div>
          ))}
        </div>
      </section>
    );
  if (!movies)
    return (
      <section className="tech-empty mt-10 flex min-h-48 flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 text-center">
        <Film className="size-8 text-cyan-300" />
        <p className="text-sm text-zinc-400">搜索影片，开始观看</p>
      </section>
    );
  if (movies.length === 0)
    return (
      <section role="status" className="py-20 text-center">
        <SearchX className="mx-auto mb-5 size-9 text-zinc-500" />
        <h2 className="text-lg text-zinc-200">暂时没有找到「{keyword}」</h2>
        <p className="mt-3 text-sm leading-7 text-zinc-500">
          换个片名或资源平台试试。
        </p>
      </section>
    );

  return (
    <section className="mt-12" aria-label="搜索结果">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100">
            搜索结果
            <span
              className="ml-3 text-xs font-normal text-zinc-500"
              role="status"
            >
              {visible.length} 个可播放版本
            </span>
          </h2>
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          <ArrowDownWideNarrow className="size-4" />
          <span className="sr-only">结果排序</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="min-h-10 rounded-lg border border-white/10 bg-zinc-900 px-3 text-zinc-300"
          >
            <option value="default">默认排序</option>
            <option value="year">年份从新到旧</option>
          </select>
        </label>
      </div>
      {platforms.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2" aria-label="按资源平台筛选">
          {[["", "全部平台"], ...platforms].map(([code, name]) => (
            <button
              key={code}
              type="button"
              aria-pressed={platform === code}
              onClick={() => setPlatform(code)}
              className={`rounded-full border px-3 py-2 text-xs transition ${
                platform === code
                  ? "border-teal-300/30 bg-teal-300/10 text-teal-200"
                  : "border-white/10 text-zinc-400 hover:text-white"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {visible.map((item) => (
          <ResultCard key={`${item.platformCode}-${item.vod_id}`} item={item} onPreview={(movie) => { returnFocus.current = document.activeElement as HTMLElement; setPreview(movie); }} />
        ))}
      </div>
      {preview && <VideoPreview key={`${preview.platformCode}:${preview.vod_id}`} movie={preview} onClose={() => setPreview(null)} returnFocus={returnFocus.current} />}
    </section>
  );
}
