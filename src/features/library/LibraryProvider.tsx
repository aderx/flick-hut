"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  LibraryCollection,
  LibraryData,
  LibraryEntry,
  LibraryMovie,
} from "./types";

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
const LibraryContext = createContext<LibraryContextValue | null>(null);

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
  if (response.status === 401) {
    window.location.assign("/login");
    throw new Error("登录已过期");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "云端同步失败");
  return data;
}

export function LibraryProvider({
  username,
  children,
}: {
  username: string | null;
  children: React.ReactNode;
}) {
  const [data, setData] = useState<LibraryData>({ favorites: [], history: [] });
  const [loading, setLoading] = useState(!!username);
  const [error, setError] = useState("");
  const version = useRef(0);
  const historyRequests = useRef(new Map<string, Promise<void>>());
  const refresh = useCallback(async () => {
    if (!username) return;
    const current = ++version.current;
    try {
      const next: LibraryData = await api();
      if (current === version.current) {
        setData(next);
        setError("");
      }
    } catch (cause) {
      if (current === version.current)
        setError(cause instanceof Error ? cause.message : "云端记录暂不可用");
    } finally {
      setLoading(false);
    }
  }, [username]);
  useEffect(() => {
    setData({ favorites: [], history: [] });
    setLoading(!!username);
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      version.current++;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [refresh, username]);

  const mutate = async (body: unknown) => {
    version.current++;
    try {
      const result = await api(body);
      setError("");
      return result;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "同步失败";
      setError(message);
      throw new Error(message);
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
    setData((current) => ({
      ...current,
      favorites: exists
        ? current.favorites.filter((item) => item.id !== movie.id)
        : [
            result.entry,
            ...current.favorites.filter((item) => item.id !== movie.id),
          ],
    }));
  };
  const saveHistory = useCallback(
    (entry: LibraryEntry) => {
      if (!username) return;
      // 同一部影片按发起顺序写入，切集时旧进度不会覆盖新一集。
      const previous =
        historyRequests.current.get(entry.id) || Promise.resolve();
      const task = previous.then(async () => {
        version.current++;
        try {
          await api({ collection: "history", action: "save", entry }, true);
          setData((current) => {
            const existing = current.history.find(
              (item) => item.id === entry.id
            );
            if (existing && existing.updatedAt > entry.updatedAt)
              return current;
            return {
              ...current,
              history: [
                entry,
                ...current.history.filter((item) => item.id !== entry.id),
              ]
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 100),
            };
          });
          setError("");
        } catch {
          setError("观看进度暂未同步，将在继续播放时重试");
        } finally {
          version.current++;
        }
      });
      historyRequests.current.set(entry.id, task);
      void task.finally(() => {
        if (historyRequests.current.get(entry.id) === task)
          historyRequests.current.delete(entry.id);
      });
    },
    [username]
  );
  const remove = async (collection: LibraryCollection, id: string) => {
    await mutate({ collection, action: "remove", id });
    setData((current) => ({
      ...current,
      [collection]: current[collection].filter((item) => item.id !== id),
    }));
  };
  const clearHistory = async () => {
    await mutate({ collection: "history", action: "clear" });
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
export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("LibraryProvider is required");
  return value;
}
