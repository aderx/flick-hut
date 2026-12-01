import "server-only";
import { createHash } from "node:crypto";
import { redis } from "@/lib/kv";
import {
  isLibraryPoster,
  type LibraryCollection,
  type LibraryEntry,
} from "./types";

const SAVE_SCRIPT = `
if ARGV[4]=='favorites' and redis.call('HEXISTS',KEYS[1],ARGV[1])==0 and redis.call('HLEN',KEYS[1])>=200 then return 0 end
local previous=redis.call('HGET',KEYS[1],ARGV[1])
if previous and ARGV[4]=='history' then
  local old=cjson.decode(previous)
  local incoming=cjson.decode(ARGV[2])
  if (old.updatedAt or 0) > incoming.updatedAt then return 1 end
end
redis.call('HSET',KEYS[1],ARGV[1],ARGV[2])
redis.call('ZADD',KEYS[2],ARGV[3],ARGV[1])
if ARGV[4]=='history' then
  local stale=redis.call('ZRANGE',KEYS[2],0,-101)
  for _,id in ipairs(stale) do redis.call('HDEL',KEYS[1],id); redis.call('ZREM',KEYS[2],id) end
end
return 1`;
function keys(username: string, collection: LibraryCollection) {
  const user = createHash("sha256").update(username).digest("hex");
  const base = `flick:{${user}}:${collection}`;
  return [base, `${base}:order`];
}
export function validateEntry(
  input: unknown,
  collection: LibraryCollection
): LibraryEntry | null {
  if (!input || typeof input !== "object") return null;
  const item = input as Record<string, unknown>;
  const string = (key: string, limit: number) =>
    typeof item[key] === "string" && (item[key] as string).length <= limit;
  if (
    !string("platformCode", 64) ||
    !/^[\w-]+$/.test(item.platformCode as string) ||
    !Number.isSafeInteger(item.videoId) ||
    Number(item.videoId) < 0 ||
    !string("title", 300) ||
    !item.title ||
    !string("poster", 2000) ||
    !string("platformName", 100) ||
    !string("year", 20)
  )
    return null;
  if (item.poster && !isLibraryPoster(item.poster as string)) return null;
  const entry: LibraryEntry = {
    id: `${item.platformCode}:${item.videoId}`,
    platformCode: item.platformCode as string,
    videoId: item.videoId as number,
    title: item.title as string,
    poster: item.poster as string,
    platformName: item.platformName as string,
    year: item.year as string,
    updatedAt: Date.now(),
  };
  if (collection === "history") {
    if (
      !Number.isInteger(item.episodeIndex) ||
      Number(item.episodeIndex) < 0 ||
      Number(item.episodeIndex) > 100000 ||
      !string("episodeName", 200) ||
      typeof item.position !== "number" ||
      !Number.isFinite(item.position) ||
      item.position < 0 ||
      item.position > 604800 ||
      typeof item.duration !== "number" ||
      !Number.isFinite(item.duration) ||
      item.duration < 0 ||
      item.duration > 604800 ||
      typeof item.updatedAt !== "number" ||
      !Number.isFinite(item.updatedAt) ||
      item.updatedAt > Date.now() + 300000 ||
      item.updatedAt <= 0
    )
      return null;
    Object.assign(entry, {
      episodeIndex: item.episodeIndex,
      episodeName: item.episodeName,
      position: item.position,
      duration: item.duration,
      updatedAt: item.updatedAt,
    });
  }
  return entry;
}
export async function readCollection(
  username: string,
  collection: LibraryCollection
) {
  const [hash, order] = keys(username, collection);
  const values = await redis<string[]>([
    "EVAL",
    "local ids=redis.call('ZREVRANGE',KEYS[2],0,-1); local out={}; for _,id in ipairs(ids) do local value=redis.call('HGET',KEYS[1],id); if value then table.insert(out,value) end end; return out",
    2,
    hash,
    order,
  ]);
  return values.map((value) => JSON.parse(value) as LibraryEntry);
}
export async function saveEntry(
  username: string,
  collection: LibraryCollection,
  entry: LibraryEntry
) {
  return redis<number>([
    "EVAL",
    SAVE_SCRIPT,
    2,
    ...keys(username, collection),
    entry.id,
    JSON.stringify(entry),
    entry.updatedAt,
    collection,
  ]);
}
export async function removeEntry(
  username: string,
  collection: LibraryCollection,
  id?: string
) {
  return redis<number>(
    id
      ? [
          "EVAL",
          "return redis.call('HDEL',KEYS[1],ARGV[1])+redis.call('ZREM',KEYS[2],ARGV[1])",
          2,
          ...keys(username, collection),
          id,
        ]
      : ["DEL", ...keys(username, collection)]
  );
}
