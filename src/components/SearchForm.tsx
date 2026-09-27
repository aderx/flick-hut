"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, Clock3, LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { useLibrary } from "@/features/library/LibraryProvider";
import { useSearchStore } from "@/store/search";
import styles from "./SearchForm.module.css";

interface SearchFormProps {
  initialKeyword: string;
  isLoading: boolean;
  onSearch: (keyword: string) => void;
  configError: boolean;
  onRetryConfig: () => void;
}

export default function SearchForm({ initialKeyword, isLoading, onSearch, configError, onRetryConfig }: SearchFormProps) {
  const { username } = useLibrary();
  const { searchPlatformList, selectedPlatformMap, updateSelectedPlatformMap, setSelectedPlatformMap } = useSearchStore();
  const historyKey = `flick-search-history:${username}`;
  const [keyword, setKeyword] = useState(initialKeyword);
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [platformsOpen, setPlatformsOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const selectedCount = Object.values(selectedPlatformMap).filter(Boolean).length;

  useEffect(() => setKeyword(initialKeyword), [initialKeyword]);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(historyKey) || "[]");
      setHistory(Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string").slice(0, 8) : []);
    } catch { setHistory([]); }
  }, [historyKey]);

  const search = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    setKeyword(trimmed);
    const next = [trimmed, ...history.filter((item) => item !== trimmed)].slice(0, 8);
    setHistory(next);
    try { localStorage.setItem(historyKey, JSON.stringify(next)); } catch { /* 搜索不依赖本地存储。 */ }
    setOpen(false);
    input.current?.blur();
    onSearch(trimmed);
  };
  const removeHistory = (item: string) => {
    const next = history.filter((value) => value !== item);
    setHistory(next);
    try { localStorage.setItem(historyKey, JSON.stringify(next)); } catch { /* 本次页面仍保留删除结果。 */ }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); search(keyword); };

  return (
    <Dialog.Root open={open} onOpenChange={(value) => { setOpen(value); if (value) setPlatformsOpen(false); }}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label="打开搜索" aria-busy={isLoading} title={initialKeyword || "搜索影片"} className={`${styles.trigger} ${isLoading || initialKeyword ? styles.highlighted : ""}`}>
          <Search className="size-3.5 shrink-0" />
          <span className="truncate">{initialKeyword || "搜索影片"}</span>
          {isLoading && <svg className={styles.progress} aria-hidden="true"><rect x="1" y="1" rx="17" pathLength="100" /></svg>}
          {isLoading && <span role="status" className="sr-only">正在搜索 {initialKeyword}</span>}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[linear-gradient(180deg,rgba(3,7,12,.96)_0%,rgba(3,7,12,.88)_38%,rgba(3,7,12,.45)_75%,rgba(3,7,12,.15)_100%)] backdrop-blur-[3px] data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content aria-describedby={undefined} onOpenAutoFocus={(event) => { event.preventDefault(); input.current?.focus(); }} className="fixed left-1/2 top-[max(24px,12svh)] z-50 max-h-[calc(100svh-max(24px,12svh)-24px)] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 overflow-y-auto rounded-2xl p-1 text-zinc-200 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2 motion-reduce:animate-none">
          <Dialog.Title className="sr-only">搜索影片</Dialog.Title>
          <form role="search" onSubmit={submit} className="mb-6 flex h-14 items-center gap-3 border-b border-white/25 px-1 focus-within:border-cyan-200/60">
            {isLoading ? <LoaderCircle className="size-5 shrink-0 animate-spin text-cyan-200" /> : <Search className="size-5 shrink-0 text-white/60" />}
            <input ref={input} aria-label="搜索影片名称" type="search" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索影片" autoComplete="off" maxLength={100} className="h-full min-w-0 flex-1 bg-transparent text-lg text-white outline-none placeholder:text-white/35 [&::-webkit-search-cancel-button]:hidden" />
            {keyword && <button type="button" aria-label="清空关键词" className="p-2 text-white/50 hover:text-white" onClick={() => { setKeyword(""); input.current?.focus(); }}><X className="size-4" /></button>}
            <button type="submit" disabled={!keyword.trim() || isLoading} className="flex h-9 shrink-0 items-center justify-center rounded-full px-3 text-xs text-cyan-200 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-35">确定</button>
          </form>
          <div role="region" aria-label="搜索历史与筛选" className="px-1">
          {history.length > 0 && <>
          <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-2"><Clock3 className="size-3.5" />搜索历史</span>
            <button type="button" onClick={() => { setHistory([]); try { localStorage.removeItem(historyKey); } catch { /* 保留当前页清空结果。 */ } }} className="px-2 py-1 hover:text-white">清空历史</button>
          </div>
          <div className="flex flex-wrap gap-2">{history.map((item) => <div key={item} className={styles.historyItem}>
            <button type="button" disabled={isLoading} onClick={() => search(item)} className="min-w-0 truncate py-2 pl-3 pr-1 text-left text-xs hover:text-cyan-100">{item}</button>
            <button type="button" aria-label={`删除搜索历史：${item}`} title="删除此条历史" onClick={() => removeHistory(item)} className={styles.historyDelete}><X className="size-3" /></button>
          </div>)}</div>
          </>}
          <div className={history.length ? "mt-5 border-t border-white/10 pt-3" : ""}>
            <button type="button" aria-expanded={platformsOpen} aria-controls="search-platforms" onClick={() => setPlatformsOpen((value) => !value)} className="flex min-h-10 w-full items-center justify-between gap-3 text-xs text-zinc-400 hover:text-white">
              <span className="flex items-center gap-2"><SlidersHorizontal className="size-3.5" />资源平台</span>
              <span className="flex items-center gap-2"><span className={configError ? "text-amber-200" : "text-zinc-500"}>{configError ? "加载失败" : selectedCount ? `已选 ${selectedCount}` : "全部"}</span><ChevronDown className={`size-3.5 transition-transform ${platformsOpen ? "rotate-180" : ""}`} /></span>
            </button>
            {platformsOpen && <div id="search-platforms" className="pt-3">
              <div className="mb-3 flex justify-end text-xs"><button type="button" disabled={isLoading} onClick={() => setSelectedPlatformMap({})} aria-pressed={!selectedCount} className={!selectedCount ? "text-cyan-200" : "text-zinc-400 hover:text-white"}>全部平台</button></div>
              {configError ? <p role="status" className="text-xs text-amber-200">平台加载失败<button type="button" onClick={onRetryConfig} className="ml-3 underline">重试</button></p> : (
                <div className="grid grid-cols-3 gap-2">{searchPlatformList.map((item) => {
                  const selected = !!selectedPlatformMap[item.code];
                  return <button type="button" key={item.code} disabled={isLoading} aria-pressed={selected} onClick={() => updateSelectedPlatformMap({ [item.code]: selected ? undefined : item })} className={`min-h-9 truncate rounded-lg border px-2 text-xs ${selected ? "border-cyan-200/30 bg-cyan-200/10 text-cyan-100" : "border-white/5 text-zinc-400 hover:bg-white/5"}`}>{item.name}</button>;
                })}</div>
              )}
            </div>}
          </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
