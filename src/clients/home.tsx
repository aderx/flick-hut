"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronUp } from "lucide-react";
import { Header } from "@/components/Header";
import { Recommendations } from "@/features/discover/Recommendations";
import { RecentReleases } from "@/features/discover/RecentReleases";
import { neutralPalette } from "@/features/discover/still-palette";
import { LibraryShelf } from "@/features/library/LibraryShelf";
import { useSearchStore } from "@/store/search";
import styles from "./home.module.css";

export default function HomeClient() {
  const [palette, setPalette] = useState(neutralPalette);
  const browse = useSearchStore((state) => state.homeBrowse);
  const setBrowse = useSearchStore((state) => state.setHomeBrowse);
  const board = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  function enter(fromKeyboard = false) {
    setBrowse(true);
    if (fromKeyboard)
      requestAnimationFrame(() =>
        board.current?.focus({ preventScroll: true })
      );
  }
  function leave(fromKeyboard = false) {
    setBrowse(false);
    if (fromKeyboard)
      requestAnimationFrame(() =>
        hero.current
          ?.querySelector<HTMLElement>('[aria-label="向下浏览片单"]')
          ?.focus({ preventScroll: true })
      );
  }
  useEffect(() => {
    const available = () =>
      !useSearchStore.getState().panelOpen &&
      !document.querySelector('[role="dialog"]');
    let total = 0;
    let previous = 0;
    const wheel = (event: WheelEvent) => {
      if (
        !available() ||
        event.ctrlKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      )
        return;
      const delta =
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
          ? window.innerHeight
          : 1);
      if (
        event.timeStamp - previous > 180 ||
        Math.sign(delta) !== Math.sign(total)
      )
        total = 0;
      previous = event.timeStamp;
      total += delta;
      if (Math.abs(total) >= 16) {
        setBrowse(total > 0);
        total = 0;
      }
    };
    const keys = (event: globalThis.KeyboardEvent) => {
      if (
        !available() ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        (event.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable=true]"
        )
      )
        return;
      const down = ["PageDown", "ArrowDown", "End"].includes(event.key);
      const up = ["PageUp", "ArrowUp", "Home"].includes(event.key);
      if (down || up) {
        event.preventDefault();
        setBrowse(down);
        requestAnimationFrame(() =>
          (down
            ? board.current
            : hero.current?.querySelector<HTMLElement>(
                '[aria-label="向下浏览片单"]'
              )
          )?.focus({ preventScroll: true })
        );
      }
    };
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keys);
      setBrowse(false);
    };
  }, [setBrowse]);

  const colors = {
    "--scene-accent": palette.accent,
    "--scene-left": palette.leftEdge,
    "--scene-right": palette.rightEdge,
  } as CSSProperties;
  return (
    <div
      className={`cinema-page ${styles.screen}`}
      data-browse={browse}
      style={colors}
    >
      <Header />
      <main
        id="main-content"
        className={styles.main}
        onTouchStart={(event) => {
          const p = event.touches[0];
          touch.current =
            event.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(event) => {
          const from = touch.current;
          touch.current = null;
          if (!from || useSearchStore.getState().panelOpen) return;
          const p = event.changedTouches[0],
            dy = p.clientY - from.y;
          if (
            Math.abs(dy) > 42 &&
            Math.abs(dy) > Math.abs(p.clientX - from.x) * 1.2
          )
            setBrowse(dy < 0);
        }}
      >
        <div
          ref={hero}
          className={styles.heroPanel}
          inert={browse}
          aria-hidden={browse}
        >
          <Recommendations
            active={!browse}
            onPaletteChange={setPalette}
            onBrowse={() => enter(true)}
          />
        </div>
        <section
          className={styles.browsePanel}
          inert={!browse}
          aria-hidden={!browse}
          aria-label="首页片单"
        >
          <div className={styles.board} ref={board} tabIndex={-1}>
            <LibraryShelf collection="history" />
            <LibraryShelf collection="favorites" />
            <div className={styles.releases}>
              {browse && <RecentReleases />}
            </div>
            <button
              type="button"
              className={styles.up}
              onClick={() => leave(true)}
              title="返回首屏"
              aria-label="返回首屏"
            >
              <ChevronUp size={18} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
