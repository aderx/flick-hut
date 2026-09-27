export function searchHref(keyword: string, platformCodes: string[] = []) {
  const params = new URLSearchParams({ q: keyword.trim() });
  const platforms = [...new Set(platformCodes)].filter(Boolean).sort();
  if (platforms.length) params.set("platforms", platforms.join(","));
  return `/search?${params}`;
}
