"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SearchForm from "@/components/SearchForm";
import { useSearchStore } from "@/store/search";
import { SiteConfig } from "@/types/config";
import { fetchApi } from "@/lib/service";
import { searchHref } from "./search-url";

export function SearchEntry({ keyword = "", platforms, isLoading = false }: { keyword?: string; platforms?: string; isLoading?: boolean }) {
  const router = useRouter();
  const { searchPlatformList, selectedPlatformMap, updateSearchPlatformList, setSelectedPlatformMap } = useSearchStore();
  const [configError, setConfigError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setConfigError(false);
    fetchApi<SiteConfig>("/api/config")
      .then(({ platformList }) => { if (active) updateSearchPlatformList(platformList); })
      .catch(() => { if (active) setConfigError(true); });
    return () => { active = false; };
  }, [attempt, updateSearchPlatformList]);

  useEffect(() => {
    if (platforms === undefined) return;
    const codes = platforms.split(",").filter(Boolean);
    setSelectedPlatformMap(Object.fromEntries(codes.map((code) => [code, searchPlatformList.find((item) => item.code === code) || { code, name: code }])));
  }, [platforms, searchPlatformList, setSelectedPlatformMap]);

  return <SearchForm initialKeyword={keyword} isLoading={isLoading} configError={configError}
    onRetryConfig={() => setAttempt((value) => value + 1)}
    onSearch={(value) => router.push(searchHref(value, Object.values(selectedPlatformMap).flatMap((item) => item ? [item.code] : [])))} />;
}
