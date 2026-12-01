import type { SearchVideoListItem } from "@/types";

export interface FilmGroup {
  key: string;
  versions: SearchVideoListItem[];
}

interface IndexedFilm extends FilmGroup {
  doubanId: number;
}

function creditNames(value?: string) {
  if (typeof value !== "string") return [];
  return value
    .normalize("NFKC")
    .toLowerCase()
    .split(/[,、/;|]+/)
    .map((name) => name.trim())
    .filter(
      (name) =>
        name &&
        !/^(暂无|未知|不详|佚名|未填写|none|null|unknown|-+)$/.test(name)
    );
}

function sharesCredit(a?: string, b?: string) {
  const names = creditNames(a);
  return (
    names.length > 0 && creditNames(b).some((name) => names.includes(name))
  );
}

export function groupResults(
  movies: SearchVideoListItem[],
  keyword: string
): FilmGroup[] {
  const groups: IndexedFilm[] = [];
  const byTitleYear = new Map<string, IndexedFilm[]>();
  const offsets = new Map<string, number>();
  const needle = keyword.normalize("NFKC").trim().toLowerCase();
  const ranked = movies
    .filter((item) => item.source?.length)
    .map((item) => {
      const title = item.vod_name.normalize("NFKC").trim().toLowerCase();
      const offset = offsets.get(item.platformCode) || 0;
      offsets.set(item.platformCode, offset + 1);
      const rawId = Number(item.vod_douban_id);
      const id = Number.isSafeInteger(rawId) && rawId > 0 ? rawId : 0;
      return {
        item,
        title,
        id,
        offset,
        relevance: title === needle ? 0 : title.startsWith(needle) ? 1 : 2,
      };
    });
  ranked.sort((a, b) => a.relevance - b.relevance || a.offset - b.offset);

  const order = new Map(ranked.map(({ item }, index) => [item, index]));
  const byRelevance = (a: SearchVideoListItem, b: SearchVideoListItem) =>
    order.get(a)! - order.get(b)!;
  // 先收齐带编号的版本，才能发现同名同年的歧义，展示时仍按原相关度排序。
  const indexed = [
    ...ranked.filter((entry) => entry.id),
    ...ranked.filter((entry) => !entry.id),
  ];
  for (const { item, title, id } of indexed) {
    const year = String(item.vod_year || "").trim();
    const bucketKey = JSON.stringify([title, year]);
    const candidates = byTitleYear.get(bucketKey) || [];
    let group = id
      ? candidates.find((candidate) => candidate.doubanId === id)
      : undefined;

    // 有平台缺少豆瓣编号时，用同名同年、共同导演和演员交叉确认；互相冲突的编号始终分开。
    if (!id && /\d{4}/.test(year)) {
      const credited = candidates.filter((candidate) =>
        candidate.versions.some(
          (other) =>
            sharesCredit(item.vod_director, other.vod_director) &&
            sharesCredit(item.vod_actor, other.vod_actor)
        )
      );
      if (credited.length === 1) group = credited[0];
    }

    if (group) {
      group.versions.push(item);
    } else {
      const next = {
        key: JSON.stringify([item.platformCode, item.vod_id]),
        doubanId: id,
        versions: [item],
      };
      candidates.push(next);
      byTitleYear.set(bucketKey, candidates);
      groups.push(next);
    }
  }
  groups.forEach((group) => group.versions.sort(byRelevance));
  return groups.sort((a, b) => byRelevance(a.versions[0], b.versions[0]));
}
