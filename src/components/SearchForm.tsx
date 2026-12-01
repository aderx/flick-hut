"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  Film,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useLibrary } from "@/features/library/LibraryProvider";
import { openFilms } from "@/features/discover/open-films";
import { useSearchStore } from "@/store/search";
import styles from "./SearchForm.module.css";

interface Props {
  initialKeyword: string;
  home: boolean;
  onSearch: (keyword: string) => void;
  configError: boolean;
  onRetryConfig: () => void;
}

export default function SearchForm({
  initialKeyword,
  home,
  onSearch,
  configError,
  onRetryConfig,
}: Props) {
  const { username } = useLibrary();
  const {
    searchPlatformList,
    selectedPlatformMap,
    updateSelectedPlatformMap,
    setSelectedPlatformMap,
    setPanelOpen,
  } = useSearchStore();
  const storageKey = username
    ? `flick-search-history:${username}`
    : "flick-guest-search-history";
  const [keyword, setKeyword] = useState(initialKeyword);
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panelId = useId();
  const selectedCount =
    Object.values(selectedPlatformMap).filter(Boolean).length;

  useEffect(() => {
    setKeyword(initialKeyword);
    setOpen(false);
    setFilters(false);
  }, [initialKeyword, home]);
  useEffect(() => {
    setPanelOpen(open);
    return () => setPanelOpen(false);
  }, [open, setPanelOpen]);
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem(storageKey) || "[]"
      );
      setHistory(
        Array.isArray(stored)
          ? stored
              .filter((value): value is string => typeof value === "string")
              .slice(0, 8)
          : []
      );
    } catch {
      setHistory([]);
    }
  }, [storageKey]);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable],[role=dialog]"
        ) ||
        document.querySelector("[role=dialog]")
      )
        return;
      event.preventDefault();
      input.current?.focus();
      setOpen(true);
    }
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", shortcut);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);

  function saveHistory(values: string[]) {
    setHistory(values);
    try {
      if (values.length)
        localStorage.setItem(storageKey, JSON.stringify(values));
      else localStorage.removeItem(storageKey);
    } catch {
      /* 存储受限时仍可在本页搜索。 */
    }
  }
  function search(value: string) {
    const query = value.trim();
    if (!query) {
      input.current?.focus();
      setOpen(true);
      return;
    }
    setKeyword(query);
    saveHistory(
      [query, ...history.filter((entry) => entry !== query)].slice(0, 8)
    );
    setOpen(false);
    input.current?.blur();
    onSearch(query);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    search(keyword);
  }

  return (
    <div
      ref={root}
      className={styles.root}
      data-open={open}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          input.current?.focus();
          setOpen(false);
          setFilters(false);
        }
      }}
    >
      <form
        role="search"
        aria-label="影片搜索"
        className={styles.field}
        onSubmit={submit}
      >
        <Search className={styles.lens} size={22} aria-hidden="true" />
        <input
          ref={input}
          type="search"
          aria-label="搜索影片名称"
          aria-controls={open ? panelId : undefined}
          placeholder="搜索电影、剧集、动漫…"
          value={keyword}
          maxLength={100}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setKeyword(event.target.value);
            setOpen(true);
          }}
        />
        {keyword && (
          <button
            type="button"
            className={styles.clear}
            aria-label="清空关键词"
            onClick={() => {
              setKeyword("");
              input.current?.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
        {!keyword && <kbd aria-hidden="true">/</kbd>}
        <button type="submit" className={styles.submit} aria-label="搜索影片">
          <ArrowRight size={19} />
        </button>
      </form>
      {open && (
        <div
          id={panelId}
          className={styles.panel}
          role="region"
          aria-label="搜索建议与平台"
        >
          <div className={styles.row}>
            <span>
              {history.length ? <Clock3 /> : <Film />}
              {history.length ? "最近搜索" : "精选影片"}
            </span>
            {history.length > 0 && (
              <button type="button" onClick={() => saveHistory([])}>
                清空历史
              </button>
            )}
          </div>
          <div className={styles.chips}>
            {(history.length
              ? history
              : openFilms.map((item) => item.vod_name)
            ).map((value) => (
              <div className={styles.chip} key={value}>
                <button type="button" onClick={() => search(value)}>
                  {value}
                </button>
                {history.length > 0 && (
                  <button
                    type="button"
                    aria-label={`删除搜索历史 ${value}`}
                    onClick={() =>
                      saveHistory(history.filter((item) => item !== value))
                    }
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            className={styles.filterToggle}
            aria-expanded={filters}
            onClick={() => setFilters(!filters)}
          >
            <span>
              <SlidersHorizontal />
              资源平台
            </span>
            <span>
              {selectedCount ? `已选 ${selectedCount}` : "全部"}
              <ChevronDown size={14} />
            </span>
          </button>
          {filters && (
            <div className={styles.choices}>
              {configError ? (
                <p role="status">
                  平台加载失败{" "}
                  <button type="button" onClick={onRetryConfig}>
                    重试
                  </button>
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    aria-pressed={!selectedCount}
                    onClick={() => setSelectedPlatformMap({})}
                  >
                    {!selectedCount && <Check />}全部平台
                  </button>
                  {searchPlatformList.map((item) => (
                    <button
                      type="button"
                      key={item.code}
                      aria-pressed={!!selectedPlatformMap[item.code]}
                      onClick={() =>
                        updateSelectedPlatformMap({
                          [item.code]: selectedPlatformMap[item.code]
                            ? undefined
                            : item,
                        })
                      }
                    >
                      {selectedPlatformMap[item.code] && <Check />}
                      {item.name}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
