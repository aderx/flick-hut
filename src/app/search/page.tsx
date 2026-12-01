import { Suspense } from "react";
import { SearchClient } from "@/features/search/SearchClient";
import SearchLoading from "./loading";

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchLoading />}>
      <SearchClient />
    </Suspense>
  );
}
