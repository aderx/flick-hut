import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { SearchClient } from "@/features/search/SearchClient";

export default async function SearchPage() {
  await requireUser();
  return <Suspense fallback={<div className="cinema-page items-center justify-center text-sm text-zinc-400">加载搜索…</div>}><SearchClient /></Suspense>;
}
