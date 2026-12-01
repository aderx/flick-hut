"use client";
import Link from "next/link";
import {
  Clock3,
  Film,
  LoaderCircle,
  Play,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/Header";
import { useLibrary } from "./LibraryProvider";
import type { LibraryEntry } from "./types";
import { usePlayback } from "@/features/playback/playback";
import { FavoriteButton } from "./FavoriteButton";

function Poster({ entry }: { entry: LibraryEntry }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
      <div className="absolute inset-0 flex items-center justify-center text-zinc-600">
        <Film className="size-9" />
      </div>
      {entry.poster && !failed && (
        <img
          src={entry.poster}
          alt=""
          onError={() => setFailed(true)}
          loading="lazy"
          className="relative size-full object-cover transition duration-500 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
      <span className="absolute bottom-3 left-3 right-3 truncate text-xs text-zinc-200">
        {entry.episodeName || entry.platformName}
      </span>
      {!!entry.duration && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10">
          <div
            className="h-full bg-cyan-300"
            style={{
              width: `${Math.min(
                100,
                ((entry.position || 0) / entry.duration) * 100
              )}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}
export function LibraryClient({ cloudAccess }: { cloudAccess: boolean }) {
  const params = useSearchParams();
  const play = usePlayback((state) => state.open);
  const collection = params.get("tab") === "history" ? "history" : "favorites";
  const {
    username,
    favorites,
    history,
    loading,
    error,
    refresh,
    remove,
    clearHistory,
  } = useLibrary();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const entries = collection === "favorites" ? favorites : history;
  const action = async (id: string, operation: () => Promise<void>) => {
    setBusy(id);
    try {
      await operation();
      setConfirmClear(false);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "操作失败");
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="cinema-page">
      <Header />
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-8 sm:px-8 lg:px-14"
      >
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">我的片库</h1>
            <p className="mt-2 text-sm text-zinc-400">
              {username
                ? username + " · 云端同步"
                : "收藏和观看记录保存在此浏览器"}
              {!username && cloudAccess && (
                <Link
                  href="/login?library=cloud"
                  className="ml-3 text-teal-200 underline underline-offset-4"
                >
                  取回旧账号片库
                </Link>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-zinc-400 hover:text-cyan-200"
          >
            <RotateCcw
              className={`size-3.5 ${loading ? "animate-spin" : ""}`}
            />
            刷新
          </button>
        </div>
        <nav aria-label="片库分类" className="mb-7 flex items-center gap-2">
          {(
            [
              ["favorites", "收藏", Star, favorites.length],
              ["history", "观看历史", Clock3, history.length],
            ] as const
          ).map(([tab, label, Icon, count]) => (
            <Link
              key={tab}
              href={`/library?tab=${tab}`}
              aria-current={tab === collection ? "page" : undefined}
              className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm ${
                tab === collection
                  ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-200"
                  : "border-white/10 text-zinc-400"
              }`}
            >
              <Icon className="size-4" />
              {label}
              <span className="text-xs opacity-60">{count}</span>
            </Link>
          ))}
        </nav>
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-200"
          >
            {error}
            <button onClick={refresh} type="button" className="ml-3 underline">
              重试
            </button>
          </div>
        )}
        {collection === "history" && entries.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center justify-end gap-3 text-xs">
            {confirmClear ? (
              <>
                <span className="text-zinc-400">清空全部观看记录？</span>
                <button
                  disabled={busy !== null}
                  type="button"
                  onClick={() => action("clear", clearHistory)}
                  className="rounded-lg bg-red-400/15 px-3 py-2 text-red-200"
                >
                  确认清空
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 text-zinc-400"
                >
                  取消
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-zinc-500 hover:text-zinc-200"
              >
                <Trash2 className="size-3.5" />
                清空历史
              </button>
            )}
          </div>
        )}
        {loading ? (
          <p
            role="status"
            className="flex items-center justify-center gap-3 py-20 text-sm text-zinc-400"
          >
            <LoaderCircle className="size-5 animate-spin" />
            加载中
          </p>
        ) : entries.length === 0 ? (
          <div className="tech-empty rounded-2xl border border-white/10 py-20 text-center">
            <Film className="mx-auto mb-4 size-8 text-cyan-300/70" />
            <p className="text-sm text-zinc-400">
              {collection === "favorites" ? "还没有收藏" : "还没有观看记录"}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 text-sm text-cyan-200"
            >
              <Play className="size-4" />
              去找片
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {entries.map((entry, index) => (
              <article key={entry.id} className="group relative min-w-0">
                <button
                  type="button"
                  className="block w-full text-left"
                  onClick={(event) => play(entries, index, event.currentTarget)}
                  aria-label={`${
                    collection === "history" ? "继续观看" : "播放"
                  } ${entry.title}`}
                >
                  <Poster entry={entry} />
                  <h2
                    className="mt-3 truncate text-sm text-zinc-200"
                    title={entry.title}
                  >
                    {entry.title}
                  </h2>
                  <p className="mt-1.5 truncate text-xs text-zinc-500">
                    {entry.platformName}
                    {collection === "history"
                      ? entry.position
                        ? ` · ${Math.floor(entry.position / 60)}:${String(
                            Math.floor(entry.position) % 60
                          ).padStart(2, "0")}`
                        : " · 刚开始观看"
                      : entry.year
                      ? ` · ${entry.year}`
                      : ""}
                  </p>
                </button>
                <div className="absolute right-2 top-2">
                  {collection === "favorites" ? (
                    <FavoriteButton movie={entry} compact />
                  ) : (
                    <button
                      type="button"
                      disabled={busy !== null}
                      aria-label={`删除 ${entry.title} 的观看记录`}
                      onClick={() =>
                        action(entry.id, () => remove("history", entry.id))
                      }
                      className="flex size-9 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-zinc-300 hover:text-white"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
