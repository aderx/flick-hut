"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { useSearchStore } from "@/store/search";
import { FavoriteButton } from "@/features/library/FavoriteButton";
import { libraryMovie } from "@/features/library/types";
import { playable, usePlayback } from "@/features/playback/playback";
import { openFilms } from "./open-films";
import { readStillPalette, type StillPalette } from "./still-palette";
import styles from "./Recommendations.module.css";

const featured = openFilms.map((movie) => playable(movie));

export function Recommendations({
  onPaletteChange,
  active,
  onBrowse,
}: {
  onPaletteChange: (palette: StillPalette) => void;
  active: boolean;
  onBrowse: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(0);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const frame = useRef<number | null>(null);
  const [auto, setAuto] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [hovered, setHovered] = useState(false);
  const preview = usePlayback((state) => Boolean(state.session));
  const play = usePlayback((state) => state.open);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const film = openFilms[index];
  const count = openFilms.length;
  const searching = useSearchStore((state) => state.panelOpen);
  const running =
    active &&
    auto &&
    !searching &&
    !hidden &&
    !focusInside &&
    !hovered &&
    !preview;

  const showLoadedStill = useCallback(
    (i: number) => {
      const image = images.current[i];
      if (!image?.naturalWidth) return;
      setVisible(i);
      onPaletteChange(readStillPalette(image));
    },
    [onPaletteChange]
  );

  useEffect(() => {
    showLoadedStill(index);
  }, [index, showLoadedStill]);

  useEffect(() => {
    const setting = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setAuto(!setting.matches);
    const visibility = () => setHidden(document.hidden);
    motion();
    visibility();
    setting.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      setting.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % count),
      10000
    );
    return () => window.clearTimeout(timer);
  }, [count, index, running]);

  function moveBackdrop(event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType !== "mouse" ||
      frame.current !== null ||
      !window.matchMedia(
        "(hover: hover) and (prefers-reduced-motion: no-preference)"
      ).matches
    )
      return;
    const { currentTarget, clientX, clientY } = event;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const bounds = currentTarget.getBoundingClientRect();
      currentTarget.style.setProperty(
        "--pan-x",
        ((clientX - bounds.left) / bounds.width) * 12 - 6 + "px"
      );
      currentTarget.style.setProperty(
        "--pan-y",
        ((clientY - bounds.top) / bounds.height) * 8 - 4 + "px"
      );
    });
  }

  function leaveBackdrop(event: PointerEvent<HTMLElement>) {
    setHovered(false);
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    event.currentTarget.style.removeProperty("--pan-x");
    event.currentTarget.style.removeProperty("--pan-y");
  }

  function advance(step: number) {
    setIndex((current) => (current + step + count) % count);
  }

  return (
    <section
      className={styles.hero}
      data-film={film.vod_id}
      data-search-open={searching}
      aria-label="本期主推"
      aria-roledescription="轮播图"
      onFocus={() => setFocusInside(true)}
      onBlur={(event) =>
        setFocusInside(event.currentTarget.contains(event.relatedTarget))
      }
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerMove={moveBackdrop}
      onPointerLeave={leaveBackdrop}
      onTouchStart={(event) => {
        const point = event.touches[0];
        touch.current = (event.target as HTMLElement).closest("button, a")
          ? null
          : { x: point.clientX, y: point.clientY };
      }}
      onTouchEnd={(event) => {
        if (!touch.current) return;
        const point = event.changedTouches[0];
        const dx = point.clientX - touch.current.x;
        const dy = point.clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy))
          advance(dx < 0 ? 1 : -1);
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        advance(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        className={styles.backdrop}
        aria-hidden="true"
        data-motion={active && auto && !hidden && !preview}
      >
        {openFilms.map((item, i) => (
          <div
            key={item.vod_id}
            className={styles.shot}
            data-active={i === visible}
            data-film={item.vod_id}
          >
            <img
              ref={(node) => {
                images.current[i] = node;
              }}
              src={item.vod_pic}
              alt=""
              fetchPriority={i === 0 ? "high" : "low"}
              decoding="async"
              onLoad={() => {
                if (i === index) showLoadedStill(i);
              }}
            />
          </div>
        ))}
      </div>
      <div className={styles.shade} aria-hidden="true" />
      <div className={styles.content}>
        <div
          key={film.vod_id}
          className={styles.copy}
          aria-live={running ? "off" : "polite"}
        >
          <h1>{film.vod_name}</h1>
          <p className={styles.original} lang="en">
            {film.vod_en}
          </p>
          <p className={styles.synopsis}>{film.vod_blurb}</p>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.play}
            onClick={(event) => play(featured, index, event.currentTarget)}
          >
            <Play fill="currentColor" size={16} aria-hidden="true" />
            立即播放
          </button>
          <FavoriteButton movie={libraryMovie(film)} compact />
        </div>
      </div>
      <button
        type="button"
        onClick={onBrowse}
        className={styles.browse}
        aria-label="向下浏览片单"
        title="浏览片单"
      >
        <ChevronDown aria-hidden="true" />
      </button>
      <div className={styles.controls}>
        <button
          type="button"
          aria-label="上一部精选"
          onClick={() => advance(-1)}
        >
          <ChevronLeft />
        </button>
        <span aria-hidden="true">
          {String(index + 1).padStart(2, "0")} <i>/</i>{" "}
          {String(count).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label="下一部精选"
          onClick={() => advance(1)}
        >
          <ChevronRight />
        </button>
        <button
          type="button"
          className={styles.motion}
          onClick={() => setAuto((value) => !value)}
          aria-label={auto ? "暂停轮播" : "继续轮播"}
        >
          {auto ? <Pause /> : <Play />}
        </button>
      </div>
      {running && (
        <span key={index} className={styles.timer} aria-hidden="true" />
      )}
    </section>
  );
}
