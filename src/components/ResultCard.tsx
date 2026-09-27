"use client";

import { Film, Play } from "lucide-react";
import { FavoriteButton } from "@/features/library/FavoriteButton";
import { libraryMovie } from "@/features/library/types";
import { useState } from "react";
import { SearchVideoListItem } from "@/types";

export default function ResultCard({ item, onPreview }: { item: SearchVideoListItem; onPreview: (item: SearchVideoListItem) => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article className="relative min-w-0">
      <button
        type="button"
        onClick={() => onPreview(item)}
        className="group block w-full min-w-0 rounded-xl text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-teal-300"
        aria-label={`速览 ${item.vod_name}，${item.platformName}`}
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-zinc-800 to-zinc-950 p-5 text-zinc-600">
            <Film className="size-10" />
            <span className="text-center text-xs">暂无封面</span>
          </div>
          {!imageFailed && item.vod_pic && (
            <img
              src={item.vod_pic}
              alt={item.vod_name}
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
              className="relative size-full object-cover transition duration-500 motion-safe:group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/15" />
          <span className="absolute right-2.5 top-2.5 max-w-[85%] truncate rounded-md bg-black/65 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
            {item.vod_remarks || `${item.source.length} 集`}
          </span>
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="flex size-12 items-center justify-center rounded-full bg-teal-300 text-zinc-950 shadow-lg">
              <Play className="ml-0.5 size-5 fill-current" />
            </span>
          </div>
          <span className="absolute bottom-3 left-3 right-3 truncate text-[11px] text-zinc-200">
            {item.platformName}
          </span>
        </div>
        <h3
          className="mt-3 truncate text-sm font-medium text-zinc-100 transition group-hover:text-teal-200"
          title={item.vod_name}
        >
          {item.vod_name}
        </h3>
        <p className="mt-1.5 truncate text-xs text-zinc-500">
          {[item.vod_year, item.type_name, item.vod_area || item.vod_lang]
            .filter(Boolean)
            .join(" · ") || "影片信息暂无"}
        </p>
      </button>
      <div className="absolute left-2 top-2">
        <FavoriteButton movie={libraryMovie(item)} compact />
      </div>
    </article>
  );
}
