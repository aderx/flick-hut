"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowDownUp,
  Check,
  CirclePlay,
  Copyright,
  Film,
  Layers3,
  ListVideo,
  Play,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { DetailAPIRes } from "@/types/detail";
import type { SearchVideoListItem } from "@/types";
import { FilmCredit } from "@/features/discover/FilmCredit";
import { openPlatform } from "@/features/discover/open-films";
import { FavoriteButton } from "@/features/library/FavoriteButton";
import { LibraryPlayer } from "@/features/library/LibraryPlayer";
import { useLibrary } from "@/features/library/LibraryProvider";
import { libraryMovie } from "@/features/library/types";
import type { PlaybackItem } from "./playback";
import { usePlaybackVersions } from "./usePlaybackVersions";
import styles from "./WatchStage.module.css";

const tabs = [
  { id: "resources", label: "资源" },
  { id: "episodes", label: "选集" },
  { id: "queue", label: "片单" },
] as const;
export type ListTab = typeof tabs[number]["id"];

interface Props {
  items: PlaybackItem[];
  index: number;
  onSelect: (index: number) => void;
  panel: ListTab | null;
  setPanel: (panel: ListTab | null) => void;
  onClose: () => void;
}

function episodeNumber(name: string) {
  const match =
    /^(?:第\s*)?0*(\d+)\s*(?:集|话|期)?(?:\s*\(?(?:完结|大结局)\)?)?$/u.exec(
      name.normalize("NFKC").trim()
    );
  return match ? Number(match[1]) : undefined;
}

export function WatchStage({
  items,
  index,
  onSelect,
  panel,
  setPanel,
  onClose,
}: Props) {
  const target = items[index];
  const { history, favorites, loading } = useLibrary();
  const [original, setOriginal] = useState(target.movie);
  const [version, setVersion] = useState<SearchVideoListItem>();
  const [choice, setChoice] = useState(target.episode);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reverse, setReverse] = useState(false);
  const [lookup, setLookup] = useState(panel === "resources");
  const [titleVisible, setTitleVisible] = useState(true);
  const activeRow = useRef<HTMLButtonElement>(null);
  const tabBar = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const movie = version || original;
  const originId = target.platformCode + ":" + target.videoId;
  const savedOrigin =
    history.find((entry) => entry.id === originId) ||
    favorites.find((entry) => entry.id === originId);
  const originTitle =
    original?.vod_name || target.title || savedOrigin?.title || "";
  const identity = movie ? movie.platformCode + ":" + movie.vod_id : originId;
  const saved = history.find((entry) => entry.id === identity);
  const title = movie?.vod_name || originTitle;
  const episodes = movie?.source;
  const requested = choice ?? saved?.episodeIndex ?? 0;
  const episode = episodes?.[requested] ? requested : 0;
  const episodeName =
    episodes && episodes.length > 1
      ? episodes[episode].name
      : movie
      ? "正片"
      : "选集";
  const rows = (episodes || [])
    .map((source, i) => ({
      label: episodes?.length === 1 ? "正片" : source.name,
      i,
    }))
    .filter((row) =>
      row.label.toLowerCase().includes(query.trim().toLowerCase())
    );
  if (reverse) rows.reverse();
  const { versions, status, retry } = usePlaybackVersions(
    target,
    original,
    originTitle,
    String(original?.vod_year || target.year || savedOrigin?.year || ""),
    lookup && (!!original || !!error)
  );

  useEffect(() => {
    if (target.movie) return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => controller.abort(), 25000);
    setError("");
    async function resolve() {
      try {
        const response = await fetch("/api/detail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platformCode: target.platformCode,
            videoId: target.videoId,
          }),
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(
            response.status === 400
              ? "这个片源已停用。"
              : "这个片源暂时无法提供影片。"
          );
        const { videoInfo }: DetailAPIRes = await response.json();
        if (!videoInfo?.source?.length)
          throw new Error("这个版本暂无可播放的线路。");
        if (active) setOriginal(videoInfo);
      } catch (cause) {
        if (active)
          setError(
            controller.signal.aborted
              ? "连接片源超时。"
              : cause instanceof Error
              ? cause.message
              : "加载影片失败。"
          );
      } finally {
        window.clearTimeout(timer);
      }
    }
    void resolve();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [target, attempt]);

  useEffect(() => {
    setTitleVisible(true);
    const timeout = window.setTimeout(() => setTitleVisible(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [title]);
  useEffect(() => {
    if (panel)
      activeRow.current?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
  }, [panel, episode, reverse, movie]);

  function selectTab(tab: ListTab, focus = false) {
    if (tab === "resources") setLookup(true);
    setPanel(tab);
    if (focus)
      tabBar.current
        ?.querySelector<HTMLElement>("#watch-tab-" + tab)
        ?.focus({ preventScroll: true });
  }
  function tabKeys(event: KeyboardEvent, i: number) {
    const next =
      event.key === "ArrowRight"
        ? (i + 1) % tabs.length
        : event.key === "ArrowLeft"
        ? (i + tabs.length - 1) % tabs.length
        : event.key === "Home"
        ? 0
        : event.key === "End"
        ? tabs.length - 1
        : -1;
    if (next < 0) return;
    event.preventDefault();
    selectTab(tabs[next].id, true);
  }
  function switchVersion(next: SearchVideoListItem) {
    if (identity === next.platformCode + ":" + next.vod_id) return;
    const current = episodes?.[episode]?.name || savedOrigin?.episodeName || "";
    const number = episodeNumber(current);
    const matching = next.source.findIndex(
      (row) =>
        row.name === current ||
        (number !== undefined && episodeNumber(row.name) === number)
    );
    setChoice(matching >= 0 ? matching : undefined);
    setQuery("");
    setVersion(next);
  }

  const actions = (
    <div
      className={styles.actions}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {movie && <FavoriteButton movie={libraryMovie(movie)} compact />}
      <button
        type="button"
        className={styles.episodeToggle}
        aria-label={
          (panel ? "收起选集" : "展开选集") + (movie ? " · " + episodeName : "")
        }
        aria-expanded={panel !== null}
        aria-controls="playback-list"
        title={panel ? "收起选集" : "展开选集"}
        onClick={() => (panel ? setPanel(null) : selectTab("episodes"))}
      >
        <ListVideo size={16} />
        <span>{episodeName}</span>
      </button>
    </div>
  );
  const overlay = (
    <>
      {title && (
        <div
          className={styles.titleOverlay}
          aria-hidden="true"
          data-visible={titleVisible}
        >
          {title}
        </div>
      )}
      <button
        className={styles.close}
        type="button"
        title="关闭播放器"
        aria-label="关闭播放器"
        onClick={onClose}
      >
        <X size={19} />
      </button>
      {panel && (
        <aside
          id="playback-list"
          className={styles.sidebar}
          aria-label="播放列表"
          onKeyDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          onTouchStart={(event) => {
            const p = event.touches[0];
            touch.current =
              event.touches.length === 1
                ? { x: p.clientX, y: p.clientY }
                : null;
          }}
          onTouchCancel={() => {
            touch.current = null;
          }}
          onTouchEnd={(event) => {
            const start = touch.current;
            touch.current = null;
            if (!start) return;
            const p = event.changedTouches[0],
              dx = p.clientX - start.x;
            if (
              Math.abs(dx) < 48 ||
              Math.abs(dx) < Math.abs(p.clientY - start.y) * 1.6
            )
              return;
            const dest =
              tabs.findIndex((tab) => tab.id === panel) + (dx < 0 ? 1 : -1);
            if (tabs[dest]) selectTab(tabs[dest].id);
          }}
        >
          <div
            ref={tabBar}
            className={styles.tabs}
            role="tablist"
            aria-label="播放列表分类"
          >
            {tabs.map((tab, i) => (
              <button
                key={tab.id}
                type="button"
                id={"watch-tab-" + tab.id}
                role="tab"
                aria-selected={panel === tab.id}
                tabIndex={panel === tab.id ? 0 : -1}
                aria-controls="watch-panel"
                onClick={() => selectTab(tab.id)}
                onKeyDown={(event) => tabKeys(event, i)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div
            id="watch-panel"
            className={styles.panel}
            role="tabpanel"
            aria-labelledby={"watch-tab-" + panel}
          >
            {panel === "episodes" && !!episodes && episodes.length > 1 && (
              <div className={styles.filters}>
                {episodes.length > 6 && (
                  <label className={styles.filter}>
                    <Search size={14} />
                    <input
                      type="search"
                      aria-label="搜索集数"
                      placeholder="搜索集数"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                )}
                <button
                  type="button"
                  className={styles.order}
                  aria-label={reverse ? "切换为正序" : "切换为倒序"}
                  title={reverse ? "切换为正序" : "切换为倒序"}
                  onClick={() => setReverse(!reverse)}
                >
                  <ArrowDownUp size={15} />
                </button>
              </div>
            )}
            <div
              className={styles.rows}
              aria-label={tabs.find((tab) => tab.id === panel)?.label}
            >
              {panel === "episodes" && (
                <>
                  {rows.map(({ label, i }) => (
                    <button
                      key={i}
                      type="button"
                      aria-current={i === episode ? "true" : undefined}
                      ref={i === episode ? activeRow : undefined}
                      onClick={() => setChoice(i)}
                    >
                      {i === episode ? (
                        <Play size={14} fill="currentColor" />
                      ) : (
                        <CirclePlay size={15} />
                      )}
                      <span>{label}</span>
                    </button>
                  ))}
                  {!rows.length && (
                    <p role="status">
                      {query
                        ? "没有匹配的集数"
                        : error
                        ? "当前资源暂无集数"
                        : "正在读取集数…"}
                    </p>
                  )}
                </>
              )}
              {panel === "queue" &&
                items.map((entry, i) => (
                  <button
                    key={entry.platformCode + ":" + entry.videoId}
                    type="button"
                    aria-current={i === index ? "true" : undefined}
                    ref={i === index ? activeRow : undefined}
                    onClick={() => onSelect(i)}
                  >
                    {i === index ? (
                      <Play size={14} fill="currentColor" />
                    ) : (
                      <Film size={15} />
                    )}
                    <span>{entry.title || title || "当前影片"}</span>
                  </button>
                ))}
              {panel === "resources" && (
                <>
                  {!original &&
                    !versions.some(
                      (row) =>
                        row.platformCode === target.platformCode &&
                        row.vod_id === target.videoId
                    ) && (
                      <button
                        type="button"
                        disabled
                        aria-current={!movie ? "true" : undefined}
                      >
                        <Layers3 size={15} />
                        <span>
                          {savedOrigin?.platformName || target.platformCode}
                          {error ? " · 暂不可用" : ""}
                        </span>
                      </button>
                    )}
                  {versions.map((row) => {
                    const key = row.platformCode + ":" + row.vod_id;
                    const duplicate = versions.some(
                      (other) =>
                        row !== other && row.platformCode === other.platformCode
                    );
                    return (
                      <button
                        key={key}
                        type="button"
                        ref={key === identity ? activeRow : undefined}
                        aria-current={key === identity ? "true" : undefined}
                        onClick={() => switchVersion(row)}
                      >
                        {key === identity ? (
                          <Check size={15} />
                        ) : (
                          <Layers3 size={15} />
                        )}
                        <span>
                          {row.platformName}
                          {duplicate
                            ? " · " + (row.vod_remarks || row.vod_id)
                            : ""}
                        </span>
                      </button>
                    );
                  })}
                  {status === "loading" && (
                    <p role="status">正在查找同片资源…</p>
                  )}
                  {status === "error" && (
                    <p role="status">
                      部分资源暂未响应{" "}
                      <button
                        className={styles.retry}
                        type="button"
                        onClick={retry}
                      >
                        重试
                      </button>
                    </p>
                  )}
                  {status === "ready" && !original && !versions.length && (
                    <p role="status">没有找到可确认的同片资源</p>
                  )}
                </>
              )}
            </div>
            {panel === "resources" &&
              movie?.platformCode === openPlatform.code && (
                <details className={styles.credit}>
                  <summary>
                    <Copyright size={13} />
                    影片与剧照署名
                  </summary>
                  <FilmCredit code={movie.platformCode} id={movie.vod_id} />
                </details>
              )}
          </div>
        </aside>
      )}
    </>
  );

  return (
    <section
      className={styles.screen}
      aria-label="视频播放区域"
      data-list={panel !== null}
    >
      <Dialog.Title className="sr-only">{title || "影片播放"}</Dialog.Title>
      {movie && !loading ? (
        <LibraryPlayer
          movie={movie}
          episode={episode}
          onNext={() => {
            if (episode + 1 < movie.source.length) setChoice(episode + 1);
          }}
          overlay={overlay}
          actions={actions}
        />
      ) : (
        <>
          <div className={styles.message} role={error ? "alert" : "status"}>
            {error || "正在读取影片…"}
            {error && (
              <button type="button" onClick={() => setAttempt((n) => n + 1)}>
                <RotateCcw size={15} />
                重试
              </button>
            )}
          </div>
          {overlay}
          <div className={styles.floatingActions}>{actions}</div>
        </>
      )}
    </section>
  );
}
