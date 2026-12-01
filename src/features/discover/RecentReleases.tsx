"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { SearchVideoListItem } from "@/types";
import ResultCard from "@/components/ResultCard";
import { playable, usePlayback } from "@/features/playback/playback";

export function RecentReleases() {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [movies, setMovies] = useState<SearchVideoListItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const play = usePlayback((state) => state.open);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 18000);
    let active = true;
    setStatus("loading");
    fetch(`/api/discover?page=${page}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!data.movies?.length) throw new Error();
        if (active) {
          setMovies(data.movies.slice(0, 6));
          setStatus("ready");
          strip.current?.scrollTo({ left: 0 });
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [page, attempt]);

  return (
    <section
      id="recent-releases"
      className="shelf"
      aria-labelledby="releases-heading"
    >
      <div className="shelf-head">
        <h2 id="releases-heading">最近更新</h2>
        {status === "error" ? (
          <button
            type="button"
            className="quiet-action"
            onClick={() => setAttempt((n) => n + 1)}
          >
            <RefreshCw size={15} />
            重新加载
          </button>
        ) : (
          <div className="shelf-pager">
            <button
              type="button"
              aria-label="上一批最近更新"
              disabled={status === "loading"}
              onClick={() => setPage((p) => ((p + 3) % 5) + 1)}
            >
              <ChevronLeft size={18} />
            </button>
            <span>{String(page).padStart(2, "0")} / 05</span>
            <button
              type="button"
              aria-label="下一批最近更新"
              disabled={status === "loading"}
              onClick={() => setPage((p) => (p % 5) + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
      {status === "error" ? (
        <p className="shelf-note" role="status">
          暂时无法获取最近更新。
        </p>
      ) : (
        <div
          ref={strip}
          className="poster-grid"
          aria-busy={status === "loading"}
        >
          {status === "loading"
            ? Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="poster-skeleton" aria-hidden="true" />
              ))
            : movies.map((movie, index) => (
                <ResultCard
                  key={movie.platformCode + ":" + movie.vod_id}
                  item={movie}
                  landscape
                  onPlay={(button) =>
                    play(
                      movies.map((item) => playable(item)),
                      index,
                      button
                    )
                  }
                />
              ))}
        </div>
      )}
    </section>
  );
}
