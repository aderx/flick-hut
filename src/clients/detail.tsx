"use client";

import Link from "next/link";
import { useLibrary } from "@/features/library/LibraryProvider";
import { FavoriteButton } from "@/features/library/FavoriteButton";
import { libraryMovie } from "@/features/library/types";
import { Header } from "@/components/Header";
import VideoPlayer from "@/components/VideoPlayer";
import { useSearchParams, useRouter } from "next/navigation";
import { DetailAPIRes } from "@/types/detail";
import { SearchVideoListItem } from "@/types";
import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ListVideo,
  LoaderCircle,
  Search,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function DetailClient() {
  const params = useSearchParams();
  const router = useRouter();
  const code = params.get("code");
  const id = params.get("id");
  const library = useLibrary();
  const savedHistory = library.history.find(
    (item) => item.id === `${code}:${id}`
  );
  const episodeParam = Number(
    params.get("p") ?? savedHistory?.episodeIndex ?? 0
  );
  const [movie, setMovie] = useState<SearchVideoListItem>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [episodeQuery, setEpisodeQuery] = useState("");
  const [descending, setDescending] = useState(false);
  const activeEpisode = useRef<HTMLButtonElement>(null);
  const source = movie?.source || [];
  const currentIndex =
    Number.isInteger(episodeParam) &&
    episodeParam >= 0 &&
    episodeParam < source.length
      ? episodeParam
      : 0;
  const currentSource = source[currentIndex];

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    setLoading(true);
    setError("");
    setMovie(undefined);
    setEpisodeQuery("");
    setDescending(false);
    const load = async () => {
      try {
        if (!code || !id)
          throw new Error("影片链接不完整，请返回搜索重新选择影片。");
        const response = await fetch("/api/detail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ platformCode: code, videoId: id }),
        });
        if (response.status === 401) {
          window.location.assign("/login");
          return;
        }
        if (!response.ok)
          throw new Error("影片信息加载失败，请重试或选择其他资源平台。");
        const { videoInfo }: DetailAPIRes = await response.json();
        if (!videoInfo?.source?.length)
          throw new Error("这个版本暂时没有可播放资源，请选择其他资源平台。");
        if (active) setMovie(videoInfo);
      } catch (cause) {
        if (active)
          setError(
            controller.signal.aborted
              ? "连接超时，请检查网络后重试。"
              : cause instanceof Error
              ? cause.message
              : "影片加载失败，请重试。"
          );
      } finally {
        clearTimeout(timeout);
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [code, id, attempt]);

  useEffect(() => {
    const button = activeEpisode.current;
    const panel = button?.parentElement;
    if (button && panel)
      panel.scrollTop =
        button.offsetTop -
        panel.offsetTop -
        panel.clientHeight / 2 +
        button.clientHeight / 2;
  }, [currentIndex, loading, descending, episodeQuery]);

  const selectEpisode = (index: number) => {
    if (!source[index] || index === currentIndex) return;
    const nextParams = new URLSearchParams(params.toString());
    nextParams.set("p", String(index));
    router.replace(`/detail?${nextParams}`, { scroll: false });
  };
  const episodes = source
    .map((episode, index) => ({ ...episode, index }))
    .filter((episode) =>
      episode.name.toLowerCase().includes(episodeQuery.trim().toLowerCase())
    );
  if (descending) episodes.reverse();
  const description = (movie?.vod_content || movie?.vod_blurb || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();

  return (
    <div className="cinema-page">
      <Header />
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-12 pt-7 sm:px-8 lg:px-14"
      >
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg text-xs text-zinc-400 hover:text-teal-200"
        >
          <ArrowLeft className="size-4" />
          返回找片
        </Link>
        {loading || library.loading ? (
          <div
            role="status"
            className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-sm text-zinc-400"
          >
            <LoaderCircle className="size-7 animate-spin text-teal-200" />
            正在加载影片信息…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center"
          >
            <AlertCircle className="size-9 text-amber-200" />
            <h1 className="text-xl">暂时无法播放</h1>
            <p className="max-w-md text-sm leading-7 text-zinc-400">{error}</p>
            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
                className="rounded-full bg-teal-300 px-5 py-2.5 text-sm text-zinc-950"
              >
                重新加载
              </button>
              <Link
                href="/"
                className="rounded-full border border-white/15 px-5 py-2.5 text-sm"
              >
                返回搜索
              </Link>
            </div>
          </div>
        ) : (
          movie && (
            <>
              <div className="mb-6 mt-5">
                <div className="flex items-start justify-between gap-4">
                  <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">
                    {movie.vod_name}
                  </h1>
                  <FavoriteButton movie={libraryMovie(movie)} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-md border border-teal-300/20 bg-teal-300/5 px-2 py-1 text-teal-200">
                    {movie.platformName}
                  </span>
                  <span>
                    {[
                      movie.vod_year,
                      movie.type_name,
                      movie.vod_area,
                      movie.vod_lang,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              </div>
              <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
                <section aria-label="视频播放" className="min-w-0">
                  <VideoPlayer
                    key={`${code}:${id}:${currentIndex}`}
                    progressKey={`flick-progress:${library.username}:${code}:${id}:${currentIndex}`}
                    initialTime={
                      savedHistory?.episodeIndex === currentIndex
                        ? savedHistory.position || 0
                        : 0
                    }
                    onProgress={(position, duration) =>
                      library.saveHistory({
                        ...libraryMovie(movie),
                        episodeIndex: currentIndex,
                        episodeName: currentSource?.name || "",
                        position,
                        duration,
                        updatedAt: Date.now(),
                      })
                    }
                    url={currentSource?.url || ""}
                    cover={movie.vod_pic}
                    hasNextEpisode={currentIndex < source.length - 1}
                    onNextEpisode={() => selectEpisode(currentIndex + 1)}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.025] p-4">
                    <p className="min-w-0 text-sm text-zinc-300">
                      <span className="mr-2 text-xs text-zinc-500">
                        正在观看
                      </span>
                      {currentSource?.name}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={currentIndex === 0}
                        onClick={() => selectEpisode(currentIndex - 1)}
                        className="flex min-h-10 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs text-zinc-300 hover:bg-white/5 disabled:opacity-30"
                      >
                        <ChevronLeft className="size-4" />
                        上一集
                      </button>
                      <button
                        type="button"
                        disabled={currentIndex >= source.length - 1}
                        onClick={() => selectEpisode(currentIndex + 1)}
                        className="flex min-h-10 items-center gap-1 rounded-lg bg-teal-300 px-3 text-xs font-medium text-zinc-950 hover:bg-teal-200 disabled:opacity-30"
                      >
                        下一集
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>
                </section>
                <aside
                  aria-label="选集"
                  className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]"
                >
                  <div className="border-b border-white/10 p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-sm font-medium">
                        <ListVideo className="size-4 text-teal-200" />
                        选集
                        <span className="text-xs text-zinc-500">
                          共 {source.length} 集
                        </span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => setDescending((value) => !value)}
                        aria-label={descending ? "切换为正序" : "切换为倒序"}
                        className="flex min-h-9 items-center gap-1.5 rounded px-2 text-xs text-zinc-400 hover:text-white"
                      >
                        <ArrowDownWideNarrow className="size-3.5" />
                        {descending ? "倒序" : "正序"}
                      </button>
                    </div>
                    <label className="mt-3 flex items-center gap-2 rounded-lg border border-white/10 bg-black/15 px-3 focus-within:border-teal-300/60 focus-within:ring-2 focus-within:ring-teal-300/10">
                      <Search className="size-3.5 shrink-0 text-zinc-500" />
                      <span className="sr-only">搜索集数</span>
                      <input
                        value={episodeQuery}
                        onChange={(event) =>
                          setEpisodeQuery(event.target.value)
                        }
                        placeholder="搜索集数，如 12"
                        className="h-10 min-w-0 w-full bg-transparent text-xs outline-none placeholder:text-zinc-600"
                      />
                    </label>
                  </div>
                  <div className="relative grid max-h-80 grid-cols-3 gap-2 overflow-y-auto p-4 sm:grid-cols-5 xl:max-h-[430px] xl:grid-cols-3">
                    {episodes.map((episode) => (
                      <button
                        ref={
                          episode.index === currentIndex
                            ? activeEpisode
                            : undefined
                        }
                        key={episode.index}
                        type="button"
                        aria-current={
                          episode.index === currentIndex ? "true" : undefined
                        }
                        onClick={() => selectEpisode(episode.index)}
                        className={`min-h-11 break-words rounded-lg border px-2 py-2.5 text-xs transition ${
                          episode.index === currentIndex
                            ? "border-teal-300/40 bg-teal-300/15 font-medium text-teal-200"
                            : "border-white/5 bg-white/[0.025] text-zinc-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {episode.name}
                      </button>
                    ))}
                    {episodes.length === 0 && (
                      <p
                        role="status"
                        className="col-span-full py-8 text-center text-xs text-zinc-500"
                      >
                        没有匹配的集数，请试试其他关键词。
                      </p>
                    )}
                  </div>
                </aside>
              </div>
              <details className="mt-7 max-w-3xl border-t border-white/10 pt-5">
                <summary className="text-sm text-zinc-400">影片信息</summary>
                {description ? (
                  <p className="mt-4 whitespace-pre-line text-sm leading-8 text-zinc-400">
                    {description}
                  </p>
                ) : (
                  <p className="mt-4 text-sm text-zinc-500">暂无简介</p>
                )}
                {movie.vod_director && (
                  <p className="mt-4 text-xs leading-6 text-zinc-400">
                    <span className="mr-3 text-zinc-500">导演</span>
                    {movie.vod_director}
                  </p>
                )}
                {movie.vod_actor && (
                  <p className="mt-2 text-xs leading-6 text-zinc-400">
                    <span className="mr-3 text-zinc-500">主演</span>
                    {movie.vod_actor}
                  </p>
                )}
              </details>
            </>
          )
        )}
      </main>
    </div>
  );
}
