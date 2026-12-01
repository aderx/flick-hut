"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { MoveList } from "@/components/MoveList";
import type { SearchVideoListItem } from "@/types";
import type { SearchAPIRes } from "@/types/search";
import styles from "./Results.module.css";

function SearchPageContent({
  keyword,
  platforms,
}: {
  keyword: string;
  platforms: string;
}) {
  const [movies, setMovies] = useState<SearchVideoListItem[]>();
  const [loading, setLoading] = useState(!!keyword);
  const [error, setError] = useState("");
  const [failedPlatforms, setFailedPlatforms] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!keyword) return;
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    setLoading(true);
    setError("");
    setFailedPlatforms([]);
    fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        keyword,
        platformCodeList: platforms.split(",").filter(Boolean),
      }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "搜索暂时不可用，请重试。");
        if (active) {
          const result: SearchAPIRes = data;
          setMovies(result.searchList || []);
          setFailedPlatforms(result.failedPlatforms || []);
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            controller.signal.aborted
              ? "搜索超时，请减少资源平台后重试。"
              : cause instanceof Error
              ? cause.message
              : "搜索暂时不可用，请重试。"
          );
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [keyword, platforms, attempt]);

  return (
    <div className={`cinema-page ${styles.page}`}>
      <Header />
      <main id="main-content" className={styles.main}>
        {error ? (
          <section role="alert" className={styles.empty}>
            <h1>搜索暂时无法完成</h1>
            <p>{error}</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)}>
              重新搜索
            </button>
          </section>
        ) : (
          <MoveList movies={movies} isLoading={loading} keyword={keyword} />
        )}
        {!!failedPlatforms.length && (
          <details className={styles.failures}>
            <summary>{failedPlatforms.length} 个平台暂未响应</summary>
            <p>{failedPlatforms.join("、")}</p>
          </details>
        )}
      </main>
    </div>
  );
}

export function SearchClient() {
  const params = useSearchParams();
  const keyword = (params.get("q") || "").trim().slice(0, 100);
  const platforms = [
    ...new Set(
      (params.get("platforms") || "")
        .split(",")
        .map((code) => code.trim())
        .filter(Boolean)
    ),
  ]
    .sort()
    .join(",");
  return (
    <SearchPageContent
      key={`${keyword}:${platforms}`}
      keyword={keyword}
      platforms={platforms}
    />
  );
}
