"use client";

import { Recommendations } from "@/features/discover/Recommendations";
import { SearchEntry } from "@/features/search/SearchEntry";
import { Header } from "@/components/Header";

export default function HomeClient() {
  return (
    <div className="cinema-page">
      <div className="absolute inset-x-0 top-0 z-30 [&_header]:border-0 [&_header]:bg-transparent [&_header]:backdrop-blur-none">
        <Header search={<SearchEntry />} />
      </div>
      <main id="main-content" className="w-full flex-1"><Recommendations /></main>
    </div>
  );
}
