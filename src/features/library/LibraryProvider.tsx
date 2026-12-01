"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  LibraryCollection,
  LibraryData,
  LibraryEntry,
  LibraryMovie,
} from "./types";
import {
  guestKey,
  guestPrefix,
  latestHistory,
  pendingPrefix,
  readEntries,
  saveBrowserHistory,
} from "./browser-library";

interface LibraryContextValue extends LibraryData {
  username: string | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  toggleFavorite: (movie: LibraryMovie) => Promise<void>;
  saveHistory: (entry: LibraryEntry) => void;
  remove: (collection: LibraryCollection, id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const empty: LibraryData = { favorites: [], history: [] };
const LibraryContext = createContext<LibraryContextValue | null>(null);

function GuestLibrary({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LibraryData>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const unavailable = "浏览器存储不可用，片库仅在当前页面保留。";
  const refresh = useCallback(async () => {
    try {
      setData({
        favorites: readEntries(guestKey("favorites")),
        history: readEntries(guestKey("history")),
      });
      setError("");
    } catch {
      setError(unavailable);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    void refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(guestPrefix))
        void refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  const write = (operation: () => void) => {
    try {
      operation();
      setError("");
    } catch {
      setError(unavailable);
    }
  };
  const saveHistory = (entry: LibraryEntry) => {
    write(() => saveBrowserHistory(guestKey("history"), entry));
    setData((current) => ({
      ...current,
      history: latestHistory(current.history, entry),
    }));
  };
  const remove = async (collection: LibraryCollection, id: string) => {
    write(() => localStorage.removeItem(guestKey(collection) + id));
    setData((current) => ({
      ...current,
      [collection]: current[collection].filter((item) => item.id !== id),
    }));
  };
  const clearHistory = async () => {
    const prefix = guestKey("history");
    write(() =>
      readEntries(prefix).forEach((item) =>
        localStorage.removeItem(prefix + item.id)
      )
    );
    setData((current) => ({ ...current, history: [] }));
  };
  const toggleFavorite = async (movie: LibraryMovie) => {
    if (data.favorites.some((item) => item.id === movie.id))
      return remove("favorites", movie.id);
    if (data.favorites.length >= 200)
      throw new Error("收藏已达 200 部，请先移除部分收藏");
    const entry = { ...movie, updatedAt: Date.now() };
    write(() =>
      localStorage.setItem(
        guestKey("favorites") + movie.id,
        JSON.stringify(entry)
      )
    );
    setData((current) => ({
      ...current,
      favorites: [
        entry,
        ...current.favorites.filter((item) => item.id !== movie.id),
      ],
    }));
  };
  return (
    <LibraryContext.Provider
      value={{
        ...data,
        username: null,
        loading,
        error,
        refresh,
        saveHistory,
        toggleFavorite,
        remove,
        clearHistory,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

async function api(body?: unknown, keepalive = false) {
  const response = await fetch(
    "/api/library",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          keepalive,
          signal: AbortSignal.timeout(10000),
        }
      : { cache: "no-store", signal: AbortSignal.timeout(10000) }
  );
  if (response.status === 401)
    throw new Error("旧账号会话已过期，刷新页面即可进入游客片库。");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "云端片库暂不可用");
  return data;
}

function AccountLibrary({
  username,
  children,
}: {
  username: string;
  children: ReactNode;
}) {
  const [data, setData] = useState<LibraryData>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pending = useRef(new Map<string, LibraryEntry>());
  const requests = useRef(new Map<string, Promise<void>>());
  const version = useRef(0);
  const prefix = pendingPrefix(username);

  const sync = useCallback(
    (id: string) => {
      const running = requests.current.get(id);
      if (running) return running;
      const send = async () => {
        // 切集或立即关闭时，同片的新进度排在上一笔之后，保留最后一次实际播放。
        while (pending.current.has(id)) {
          const entry = pending.current.get(id)!;
          try {
            await api({ collection: "history", action: "save", entry }, true);
            version.current++;
            if (pending.current.get(id) === entry) {
              pending.current.delete(id);
              try {
                const stored = JSON.parse(
                  localStorage.getItem(prefix + id) || "null"
                );
                if (stored && stored.updatedAt <= entry.updatedAt)
                  localStorage.removeItem(prefix + id);
              } catch {
                /* 云端已确认，当前标签页无须再重试。 */
              }
            }
            setError("");
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message + "，观看进度待同步。"
                : "观看进度待同步"
            );
            break;
          }
        }
      };
      const task = send().finally(() => requests.current.delete(id));
      requests.current.set(id, task);
      return task;
    },
    [prefix]
  );

  const refresh = useCallback(async () => {
    const start = ++version.current;
    try {
      for (const entry of readEntries(prefix)) {
        const queued = pending.current.get(entry.id);
        if (!queued || queued.updatedAt < entry.updatedAt)
          pending.current.set(entry.id, entry);
      }
    } catch {
      /* 本地存储受限时仍可读取云端。 */
    }
    const queued = [...pending.current.values()];
    if (queued.length)
      setData((current) => ({
        ...current,
        history: queued.reduce(latestHistory, current.history),
      }));
    try {
      const next: LibraryData = await api();
      if (start === version.current) {
        const history = [...pending.current.values()].reduce(
          latestHistory,
          next.history
        );
        setData({ favorites: next.favorites, history });
        setError("");
      }
      for (const id of pending.current.keys()) void sync(id);
    } catch (cause) {
      if (start === version.current)
        setError(cause instanceof Error ? cause.message : "云端片库暂不可用");
    } finally {
      setLoading(false);
    }
  }, [prefix, sync]);
  useEffect(() => {
    void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      version.current++;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);
  const saveHistory = (entry: LibraryEntry) => {
    version.current++;
    setData((current) => ({
      ...current,
      history: latestHistory(current.history, entry),
    }));
    pending.current.set(entry.id, entry);
    try {
      saveBrowserHistory(prefix, entry);
    } catch {
      /* 本地不可写时仍立即提交云端。 */
    }
    void sync(entry.id);
  };
  const mutate = async (body: unknown) => {
    version.current++;
    try {
      const result = await api(body);
      setError("");
      return result;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "同步失败");
      throw cause;
    } finally {
      version.current++;
    }
  };
  const toggleFavorite = async (movie: LibraryMovie) => {
    const exists = data.favorites.some((item) => item.id === movie.id);
    const result = await mutate({
      collection: "favorites",
      action: exists ? "remove" : "save",
      entry: movie,
      id: movie.id,
    });
    setData((current) => {
      const rest = current.favorites.filter((item) => item.id !== movie.id);
      return { ...current, favorites: exists ? rest : [result.entry, ...rest] };
    });
  };
  const forgetPending = (id: string) => {
    pending.current.delete(id);
    try {
      localStorage.removeItem(prefix + id);
    } catch {
      /* 当前页面的队列已经清理。 */
    }
  };
  const remove = async (collection: LibraryCollection, id: string) => {
    if (collection === "history") await requests.current.get(id);
    await mutate({ collection, action: "remove", id });
    if (collection === "history") forgetPending(id);
    setData((current) => ({
      ...current,
      [collection]: current[collection].filter((entry) => entry.id !== id),
    }));
  };
  const clearHistory = async () => {
    await Promise.all(requests.current.values());
    await mutate({ collection: "history", action: "clear" });
    for (const id of pending.current.keys()) forgetPending(id);
    setData((current) => ({ ...current, history: [] }));
  };
  return (
    <LibraryContext.Provider
      value={{
        ...data,
        username,
        loading,
        error,
        refresh,
        toggleFavorite,
        saveHistory,
        remove,
        clearHistory,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function LibraryProvider({
  username,
  children,
}: {
  username: string | null;
  children: ReactNode;
}) {
  return username ? (
    <AccountLibrary key={username} username={username}>
      {children}
    </AccountLibrary>
  ) : (
    <GuestLibrary>{children}</GuestLibrary>
  );
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("LibraryProvider is required");
  return value;
}
