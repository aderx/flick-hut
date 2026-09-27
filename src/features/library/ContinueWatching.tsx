"use client";
import Link from "next/link";
import { Play } from "lucide-react";
import { useLibrary } from "./LibraryProvider";
import { libraryHref } from "./types";
export function ContinueWatching() {
  const { history } = useLibrary();
  if (!history.length) return null;
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-medium text-zinc-200">继续观看</h2>
        <Link
          href="/library?tab=history"
          className="text-xs text-zinc-500 hover:text-cyan-200"
        >
          全部历史
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {history.slice(0, 4).map((entry) => (
          <Link
            key={entry.id}
            href={libraryHref(entry, true)}
            prefetch={false}
            className="tech-panel flex min-w-0 items-center gap-3 rounded-xl border border-white/10 p-4 transition hover:border-cyan-300/30"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cyan-300/10 text-cyan-200">
              <Play className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm text-zinc-200">{entry.title}</h3>
              <p className="mt-1 text-xs text-zinc-500">
                {entry.episodeName} · {Math.floor((entry.position || 0) / 60)}{" "}
                分钟
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
