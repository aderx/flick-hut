"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import {
  ArrowDownToLine,
  ArrowDownWideNarrow,
  ArrowUpToLine,
  ChevronDown,
  SearchX,
} from "lucide-react";
import type { SearchVideoListItem } from "@/types";
import ResultCard from "./ResultCard";
import { playable, usePlayback } from "@/features/playback/playback";
import { groupResults } from "@/features/search/group-results";
import { openFilms } from "@/features/discover/open-films";
import styles from "@/features/search/Results.module.css";

const pageSize = 24;

export function SearchSkeleton() {
  return (
    <section
      className={styles.rise}
      role="status"
      aria-busy="true"
      aria-label="正在搜索影片"
    >
      <div className={styles.skeleton} aria-hidden="true">
        <div className={styles.toolbar}>
          <div className={styles.filters}>
            {Array.from({ length: 6 }, (_, i) => (
              <i className={styles.ghostChip} key={i} />
            ))}
          </div>
          <i className={styles.ghostSort} />
        </div>
        <div className={styles.grid}>
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className={styles.ghostCard}>
              <i />
              <b />
              <small />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ScrollButtons({
  hasMore,
  expand,
}: {
  hasMore: boolean;
  expand: () => void;
}) {
  const [edges, setEdges] = useState({ top: true, bottom: false });
  useEffect(() => {
    function measure() {
      const root = document.scrollingElement;
      if (!root) return;
      const top = root.scrollTop < 3;
      const bottom =
        Math.ceil(root.scrollTop + root.clientHeight) >= root.scrollHeight - 2;
      setEdges((previous) =>
        previous.top === top && previous.bottom === bottom
          ? previous
          : { top, bottom }
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);
  function jump(bottom: boolean) {
    // 分批展示的结果先一次展开，向下按钮才能到达最后一部影片。
    if (bottom && hasMore) flushSync(expand);
    window.scrollTo({
      top: bottom ? document.documentElement.scrollHeight : 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <nav className={styles.scrollButtons} aria-label="列表滚动">
      <button
        type="button"
        aria-label="回到顶部"
        title="回到顶部"
        disabled={edges.top}
        onClick={() => jump(false)}
      >
        <ArrowUpToLine />
      </button>
      <button
        type="button"
        aria-label="跳到底部"
        title="跳到底部"
        disabled={edges.bottom && !hasMore}
        onClick={() => jump(true)}
      >
        <ArrowDownToLine />
      </button>
    </nav>
  );
}

interface Props {
  movies?: SearchVideoListItem[];
  isLoading: boolean;
  keyword: string;
}

export function MoveList({ movies, isLoading, keyword }: Props) {
  const play = usePlayback((state) => state.open);
  const [platform, setPlatform] = useState("");
  const [sort, setSort] = useState("default");
  const [limit, setLimit] = useState(pageSize);
  const groups = useMemo(
    () => groupResults(movies || (keyword ? [] : openFilms), keyword),
    [movies, keyword]
  );
  const platforms = useMemo(
    () =>
      Array.from(
        new Map(
          (movies || []).map((item) => [item.platformCode, item.platformName])
        )
      ),
    [movies]
  );
  const visible = useMemo(() => {
    const matches = groups.flatMap((group) => {
      const selected = platform
        ? group.versions.find((movie) => movie.platformCode === platform)
        : group.versions[0];
      return selected ? [{ ...group, selected }] : [];
    });
    if (sort === "year")
      matches.sort(
        (a, b) =>
          (parseInt(String(b.selected.vod_year), 10) || 0) -
          (parseInt(String(a.selected.vod_year), 10) || 0)
      );
    if (sort === "title")
      matches.sort((a, b) =>
        a.selected.vod_name.localeCompare(b.selected.vod_name, "zh-CN")
      );
    return matches;
  }, [groups, platform, sort]);

  if (isLoading) return <SearchSkeleton />;
  if (!visible.length)
    return (
      <section className={styles.empty} role="status">
        <SearchX size={34} />
        <h1>没有找到「{keyword}」</h1>
        <p>换个片名，或在搜索栏中更换资源平台。</p>
      </section>
    );

  return (
    <section
      className={styles.results}
      aria-label={keyword ? "影片列表" : "精选放映"}
    >
      {keyword ? (
        <>
          <p className="sr-only" role="status">
            {visible.length} 部影片，
            {platform
              ? (movies || []).filter((item) => item.platformCode === platform)
                  .length
              : movies?.length}{" "}
            个版本
          </p>
          <div className={styles.toolbar}>
            <nav className={styles.filters} aria-label="按资源平台筛选">
              {[["", "全部平台"], ...platforms].map(([code, name]) => (
                <button
                  type="button"
                  key={code}
                  aria-pressed={platform === code}
                  onClick={() => {
                    setPlatform(code);
                    setLimit(pageSize);
                  }}
                >
                  {name}
                </button>
              ))}
            </nav>
            <label className={styles.sort}>
              <ArrowDownWideNarrow size={16} />
              <select
                aria-label="结果排序"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setLimit(pageSize);
                }}
              >
                <option value="default">相关度排序</option>
                <option value="year">年份从新到旧</option>
                <option value="title">按片名排序</option>
              </select>
              <ChevronDown size={13} />
            </label>
          </div>
        </>
      ) : (
        <h1 className={styles.featuredTitle}>精选放映</h1>
      )}
      <div className={styles.grid}>
        {visible.slice(0, limit).map((group, i) => (
          <div
            key={group.key}
            className={styles.tile}
            style={{ "--order": Math.min(i % pageSize, 10) } as CSSProperties}
          >
            <ResultCard
              item={group.selected}
              versions={group.versions}
              onPlay={(button) =>
                play(
                  visible.map((film) => playable(film.selected, film.versions)),
                  i,
                  button
                )
              }
            />
          </div>
        ))}
      </div>
      {visible.length > limit && (
        <button
          className={styles.more}
          type="button"
          onClick={() => setLimit((value) => value + pageSize)}
        >
          显示更多
          <ChevronDown size={16} />
        </button>
      )}
      <ScrollButtons
        hasMore={visible.length > limit}
        expand={() => setLimit(visible.length)}
      />
    </section>
  );
}
