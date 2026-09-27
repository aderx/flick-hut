"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { MoveList } from "@/components/MoveList";
import { SearchVideoListItem } from "@/types";
import { SearchAPIRes } from "@/types/search";
import { SearchEntry } from "./SearchEntry";

function SearchPageContent({ keyword, platforms }: { keyword: string; platforms: string }) {
  const [movies, setMovies] = useState<SearchVideoListItem[]>();
  const [loading, setLoading] = useState(!!keyword);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!keyword) return;
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    setLoading(true);
    setError("");
    fetch("/api/search", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
      body: JSON.stringify({ keyword, platformCodeList: platforms.split(",").filter(Boolean) }),
    }).then(async (response) => {
      if (response.status === 401) { window.location.reload(); return; }
      if (!response.ok) throw new Error();
      const data: SearchAPIRes = await response.json();
      if (active) setMovies(data.searchList || []);
    }).catch(() => {
      if (active) setError(controller.signal.aborted ? "搜索超时，请减少资源平台后重试。" : "搜索暂时不可用，请重试。");
    }).finally(() => { window.clearTimeout(timeout); if (active) setLoading(false); });
    return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
  }, [keyword, platforms, attempt]);

  return <div className="cinema-page">
    <Header search={<SearchEntry keyword={keyword} platforms={platforms} isLoading={loading} />} />
    <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-5 pb-16 sm:px-8 lg:px-14">
      <Link href="/" className="mt-6 inline-flex min-h-10 items-center gap-2 text-xs text-zinc-400 hover:text-white"><ArrowLeft className="size-4" />返回推荐</Link>
      {error ? <section role="alert" className="py-20 text-center text-sm text-zinc-400">
        <p>{error}</p><button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-5 rounded-full bg-teal-300 px-5 py-2.5 text-zinc-950">重新搜索</button>
      </section> : <MoveList movies={movies} isLoading={loading} keyword={keyword} />}
    </main>
  </div>;
}

export function SearchClient() {
  const params = useSearchParams();
  const keyword = (params.get("q") || "").trim().slice(0, 100);
  const platforms = [...new Set((params.get("platforms") || "").split(",").map((code) => code.trim()).filter(Boolean))].sort().join(",");
  return <SearchPageContent key={`${keyword}:${platforms}`} keyword={keyword} platforms={platforms} />;
}
