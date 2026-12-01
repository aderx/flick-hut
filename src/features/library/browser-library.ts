import {
  isLibraryPoster,
  type LibraryCollection,
  type LibraryEntry,
} from "./types";

export const guestPrefix = "flick-library:v1:guest:";
export const pendingPrefix = (username: string) =>
  `flick-library:v1:pending:${encodeURIComponent(username)}:`;

export function readEntries(prefix: string): LibraryEntry[] {
  const entries: LibraryEntry[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const item: LibraryEntry = JSON.parse(raw);
      if (
        item &&
        Number.isFinite(item.updatedAt) &&
        Number.isSafeInteger(item.videoId) &&
        typeof item.title === "string" &&
        typeof item.platformCode === "string" &&
        item.id === `${item.platformCode}:${item.videoId}` &&
        key === prefix + item.id
      ) {
        entries.push({
          ...item,
          poster: isLibraryPoster(item.poster || "") ? item.poster : "",
        });
      }
    } catch {
      /* 单条旧记录损坏时仍可读取其他影片。 */
    }
  }
  return entries.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function latestHistory(entries: LibraryEntry[], entry: LibraryEntry) {
  const previous = entries.find((item) => item.id === entry.id);
  if (previous && previous.updatedAt > entry.updatedAt) return entries;
  return [entry, ...entries.filter((item) => item.id !== entry.id)]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 100);
}

export function saveBrowserHistory(prefix: string, entry: LibraryEntry) {
  const entries = readEntries(prefix);
  const latest = latestHistory(entries, entry);
  if (entries === latest) return;
  // 每部影片占一个键，其他标签页记录不同影片时互不覆盖。
  localStorage.setItem(prefix + entry.id, JSON.stringify(entry));
  const retained = new Set(latest.map((item) => item.id));
  for (const item of [...entries, entry]) {
    if (!retained.has(item.id)) localStorage.removeItem(prefix + item.id);
  }
}

export const guestKey = (collection: LibraryCollection) =>
  guestPrefix + collection + ":";
