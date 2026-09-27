"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { ExternalLink, X } from "lucide-react";
import { useState } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import { useLibrary } from "@/features/library/LibraryProvider";
import { SearchVideoListItem } from "@/types";

export function VideoPreview({ movie, onClose, returnFocus }: { movie: SearchVideoListItem; onClose: () => void; returnFocus: HTMLElement | null }) {
  const { username } = useLibrary();
  const [episode, setEpisode] = useState(0);
  const source = movie.source[episode];
  const detailHref = `/detail?${new URLSearchParams({ code: movie.platformCode, id: String(movie.vod_id), p: String(episode) })}`;
  const description = (movie.vod_content || movie.vod_blurb || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();

  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
      <Dialog.Content aria-describedby={undefined} onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus?.focus(); }}
        className="fixed left-1/2 top-1/2 z-50 max-h-[92svh] w-[min(1040px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-white/10 bg-[#0b1018] text-zinc-100 shadow-2xl outline-none">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4 sm:px-6">
          <div className="min-w-0">
            <Dialog.Title className="line-clamp-2 text-base font-medium sm:text-lg">{movie.vod_name}</Dialog.Title>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500"><span className="text-teal-200">{movie.platformName}</span>{[movie.vod_year, movie.vod_area, movie.vod_lang].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link href={detailHref} target="_blank" rel="noopener noreferrer" prefetch={false} aria-label="在新窗口打开" title="在新窗口打开" onClick={onClose}
              className="flex size-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white"><ExternalLink className="size-4" /></Link>
            <Dialog.Close aria-label="关闭速览" className="flex size-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white"><X className="size-5" /></Dialog.Close>
          </div>
        </div>
        <div className="p-3 sm:p-5">
          {source ? <VideoPlayer key={`${movie.platformCode}:${movie.vod_id}:${episode}`} url={source.url} cover={movie.vod_pic}
            progressKey={`flick-progress:${username}:${movie.platformCode}:${movie.vod_id}:${episode}`}
            hasNextEpisode={episode < movie.source.length - 1} onNextEpisode={() => setEpisode((index) => Math.min(index + 1, movie.source.length - 1))} />
            : <p role="status" className="py-16 text-center text-sm text-zinc-400">暂无可播放内容，请选择其他版本。</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-zinc-400">
            <span>{movie.vod_remarks || `共 ${movie.source.length} 集`}</span>
            <label className="flex items-center gap-3">选集
              <select aria-label="速览选集" value={episode} onChange={(event) => setEpisode(Number(event.target.value))} className="h-9 max-w-52 rounded-lg border border-white/10 bg-zinc-900 px-3 text-zinc-200">
                {movie.source.map((item, index) => <option key={index} value={index}>{item.name}</option>)}
              </select>
            </label>
          </div>
          {description && <details className="mt-4 text-xs text-zinc-500"><summary className="cursor-pointer py-1">剧情简介</summary><p className="mt-2 whitespace-pre-line leading-6">{description}</p></details>}
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
