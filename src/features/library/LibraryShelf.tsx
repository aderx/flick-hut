"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  History,
  Play,
  Star,
} from "lucide-react";
import { usePlayback } from "@/features/playback/playback";
import { useLibrary } from "./LibraryProvider";
import type { LibraryCollection, LibraryEntry } from "./types";
import styles from "./LibraryShelf.module.css";

function progressLabel(entry: LibraryEntry) {
  const seconds = Math.floor(entry.position || 0);
  const time =
    seconds > 0
      ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
      : "刚开始观看";
  return [entry.episodeName, time].filter(Boolean).join(" · ");
}

export function LibraryShelf({
  collection,
}: {
  collection: LibraryCollection;
}) {
  const library = useLibrary();
  const entries = library[collection];
  const watching = collection === "history";
  const title = watching ? "观看历史" : "我的收藏";
  const Icon = watching ? History : Star;
  const open = usePlayback((state) => state.open);
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ prev: false, next: false });

  useEffect(() => {
    const strip = rail.current;
    if (!strip) return;
    const update = () => {
      const prev = strip.scrollLeft > 2;
      const next = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2;
      setEdges((current) =>
        current.prev === prev && current.next === next
          ? current
          : { prev, next }
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    strip.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      strip.removeEventListener("scroll", update);
    };
  }, [entries.length]);
  function shift(direction: number) {
    const strip = rail.current;
    if (strip)
      strip.scrollBy({
        left: direction * strip.clientWidth,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }

  return (
    <section
      className={styles.shelf}
      data-collection={collection}
      aria-labelledby={"home-" + collection}
    >
      <header className={styles.head}>
        <h2 id={"home-" + collection}>
          <Icon aria-hidden="true" />
          {title}
        </h2>
        <div className={styles.tools}>
          {!!entries.length && (edges.prev || edges.next) && (
            <>
              <button
                type="button"
                aria-label={title + "上一页"}
                disabled={!edges.prev}
                onClick={() => shift(-1)}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                aria-label={title + "下一页"}
                disabled={!edges.next}
                onClick={() => shift(1)}
              >
                <ChevronRight size={15} />
              </button>
            </>
          )}
          <Link
            href={"/library?tab=" + collection}
            aria-label={"查看全部" + title}
            title={"查看全部" + title}
          >
            全部
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </header>
      {entries.length ? (
        <div className={styles.rail} ref={rail}>
          {entries.map((entry, i) => (
            <button
              className={styles.card}
              key={entry.id}
              type="button"
              aria-label={(watching ? "继续观看 " : "播放收藏 ") + entry.title}
              onClick={(event) => open(entries, i, event.currentTarget)}
            >
              <Clapperboard className={styles.placeholder} aria-hidden="true" />
              {entry.poster && (
                <img
                  key={entry.poster}
                  src={entry.poster}
                  alt=""
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                />
              )}
              <span className={styles.caption}>
                <strong>{entry.title}</strong>
                <small>
                  {watching
                    ? progressLabel(entry)
                    : [entry.year, entry.platformName]
                        .filter(Boolean)
                        .join(" · ")}
                </small>
              </span>
              <span className={styles.play} aria-hidden="true">
                <Play size={13} fill="currentColor" />
              </span>
              {watching && !!entry.duration && (
                <span className={styles.track} aria-hidden="true">
                  <i
                    style={{
                      width:
                        Math.min(
                          100,
                          ((entry.position || 0) / entry.duration) * 100
                        ) + "%",
                    }}
                  />
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.empty} role="status">
          <span className={styles.emblem}>
            <Icon aria-hidden="true" />
          </span>
          <span>
            {library.loading
              ? "正在读取片库…"
              : library.error || (watching ? "还没有观看记录" : "还没有收藏")}
          </span>
          {library.error && (
            <button type="button" onClick={library.refresh}>
              重试
            </button>
          )}
        </div>
      )}
    </section>
  );
}
