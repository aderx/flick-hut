"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as Popover from "@radix-ui/react-popover";
import { ChevronUp, Pause, Play } from "lucide-react";
import { SearchVideoListItem } from "@/types";
import styles from "./Recommendations.module.css";

const SLIDE_MS = 8000;
const BATCHES = 5;

export function Recommendations() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [batchMenuOpen, setBatchMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [failedPosters, setFailedPosters] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [movies, setMovies] = useState<SearchVideoListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const elapsed = useRef(0);
  const touchStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const resetProgress = useCallback(() => { elapsed.current = 0; setProgress(0); }, []);
  const changeBatch = useCallback((direction: number) => {
    setLoading(true);
    resetProgress();
    setPage((value) => (value - 1 + direction + BATCHES) % BATCHES + 1);
  }, [resetProgress]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    let active = true;
    setLoading(true);
    setError("");
    fetch(`/api/discover?page=${page}`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) { window.location.assign("/login"); return; }
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (active) {
          setMovies(data.movies.slice(0, 6));
          setActiveIndex(0);
          resetProgress();
          setFailedPosters([]);
        }
      })
      .catch(() => { if (active) setError("推荐暂时不可用，请稍后重试"); })
      .finally(() => { window.clearTimeout(timeout); if (active) setLoading(false); });
    return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
  }, [page, attempt, resetProgress]);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setAutoPlay(!reducedMotion.matches);
    const motionChanged = () => setAutoPlay(!reducedMotion.matches);
    const visibilityChanged = () => setHidden(document.hidden);
    visibilityChanged();
    reducedMotion.addEventListener("change", motionChanged);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      reducedMotion.removeEventListener("change", motionChanged);
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, []);

  const running = autoPlay && !hidden && !loading && !error && movies.length > 0;
  useEffect(() => {
    if (!running) return;
    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      elapsed.current = Math.min(SLIDE_MS, elapsed.current + now - lastTick);
      lastTick = now;
      setProgress(elapsed.current / SLIDE_MS);
    }, 80);
    return () => window.clearInterval(timer);
  }, [running, activeIndex, page]);

  // 进度与切片共用计时结果；最后一片完成后换批，新批从第一片开始。
  useEffect(() => {
    if (progress < 1 || loading || error) return;
    if (activeIndex === movies.length - 1) changeBatch(1);
    else { resetProgress(); setActiveIndex((index) => index + 1); }
  }, [progress, loading, error, activeIndex, movies.length, changeBatch, resetProgress]);

  const selectSlide = (index: number) => { resetProgress(); setActiveIndex(index); };
  const current = movies[activeIndex];
  const href = current ? `/detail?${new URLSearchParams({ code: current.platformCode, id: String(current.vod_id) })}` : "/";

  return (
    <section className={styles.hero} aria-label="首页推荐" aria-roledescription="轮播图" aria-busy={loading}
      onKeyDown={(event) => {
        if (!loading && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault(); changeBatch(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onTouchStart={(event) => { swiped.current = false; touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current !== null && !loading) {
          const distance = event.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(distance) > 50) { swiped.current = true; changeBatch(distance > 0 ? -1 : 1); }
        }
        touchStart.current = null;
      }} onTouchCancel={() => { touchStart.current = null; }}>
      <div className={styles.atmosphere} aria-hidden="true" />
      {movies.map((movie, index) => {
        const poster = movie.vod_pic_slide || movie.vod_pic;
        return poster && !failedPosters.includes(poster) ? <img
          key={`${page}-${movie.platformCode}-${movie.vod_id}`} src={poster} alt="" aria-hidden="true" decoding="async"
          onError={() => setFailedPosters((values) => [...values, poster])}
          style={{ animationPlayState: running ? "running" : "paused" }}
          className={`${styles.backdrop} ${index === activeIndex ? styles.activeBackdrop : ""}`}
        /> : null;
      })}
      <div className={styles.shade} aria-hidden="true" />
      <div className={styles.edge} aria-hidden="true" />
      {!loading && !error && current && <Link href={href} prefetch={false} target="_blank" rel="noopener noreferrer" aria-label={`在新标签页播放 ${current.vod_name}`} className={styles.slideLink} onClick={(event) => {
        if (swiped.current) { event.preventDefault(); swiped.current = false; }
      }} />}
      <div className={styles.content}>
        {error ? <div role="status" className={styles.placeholder}>{error}<button type="button" className={styles.retry} onClick={() => { setLoading(true); setAttempt((value) => value + 1); }}>重试</button></div>
          : loading || !current ? <div role="status" className={styles.placeholder}>正在选片<span className="motion-safe:animate-pulse">…</span></div>
          : <div key={`${page}-${activeIndex}`} className={styles.caption} role="group" aria-roledescription="幻灯片" aria-label={`第 ${page} 批 · ${activeIndex + 1} / ${movies.length}：${current.vod_name}`}>
            <h1 className={styles.title} title={current.vod_name}>{current.vod_name}</h1>
            <p className={styles.metadata}>{[current.vod_year, current.type_name].filter(Boolean).join("  /  ")}</p>
          </div>}
      </div>
      <div className={styles.bottom}>
        <div className={styles.filmstrip} aria-label="选择推荐影片">
          {movies.map((movie, index) => <button key={`${movie.platformCode}-${movie.vod_id}`} type="button" disabled={loading || !!error}
            aria-label={`推荐 ${index + 1}：${movie.vod_name}`} aria-pressed={activeIndex === index} onClick={() => selectSlide(index)}
            className={`${styles.film} ${activeIndex === index ? styles.selectedFilm : ""}`}>
            <span className={styles.filmName}>{movie.vod_name}</span>
            <span className={styles.filmTrack}
              role={index === activeIndex ? "progressbar" : undefined}
              aria-label={index === activeIndex ? "当前影片轮播进度" : undefined}
              aria-valuemin={index === activeIndex ? 0 : undefined}
              aria-valuemax={index === activeIndex ? 100 : undefined}
              aria-valuenow={index === activeIndex ? Math.round(progress * 100) : undefined}
              aria-hidden={index !== activeIndex ? true : undefined}>
              <span className={styles.filmProgress} style={{ transform: `scaleX(${index < activeIndex ? 1 : index === activeIndex ? progress : 0})` }} />
            </span>
          </button>)}
        </div>
        <nav className={styles.batches} aria-label="推荐批次">
          <button type="button" disabled={!current || loading || !!error}
            aria-label={`第 ${page} 批推荐，${autoPlay ? "暂停轮播" : "继续轮播"}`}
            title={autoPlay ? "暂停轮播" : "继续轮播"}
            onClick={() => setAutoPlay((value) => !value)} className={`${styles.batchCurrent} ${!autoPlay ? styles.pausedBatch : ""}`}>
            <span className={styles.batchNumber} aria-hidden="true">{String(page).padStart(2, "0")}</span>
            <span className={styles.batchIcon} aria-hidden="true">{autoPlay ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</span>
          </button>
          <Popover.Root open={batchMenuOpen} onOpenChange={setBatchMenuOpen}>
            <Popover.Trigger asChild>
              <button type="button" aria-label="选择推荐批次" className={styles.batchPicker}>
                <span aria-hidden="true">/ {String(BATCHES).padStart(2, "0")}</span><ChevronUp className="size-3" aria-hidden="true" />
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content side="top" align="end" sideOffset={10} className={styles.batchMenu} aria-label="选择推荐批次">
                {Array.from({ length: BATCHES }, (_, index) => <button key={index} type="button" disabled={loading}
                  aria-label={`第 ${index + 1} 批推荐`} aria-current={page === index + 1 ? "true" : undefined}
                  className={`${styles.batchOption} ${page === index + 1 ? styles.selectedBatch : ""}`}
                  onClick={() => {
                    if (page !== index + 1) changeBatch(index + 1 - page);
                    else setAutoPlay((value) => !value);
                    setBatchMenuOpen(false);
                  }}>{String(index + 1).padStart(2, "0")}</button>)}
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </nav>
      </div>
    </section>
  );
}
