"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Wordmark } from "@/components/Header";
import SearchForm from "@/components/SearchForm";
import { useSearchStore } from "@/store/search";
import { fetchApi } from "@/lib/service";
import { searchHref } from "./search-url";
import styles from "./SearchEntry.module.css";

type Platform = { name: string; code: string };
type Scene = { image: string; position: string };

function SearchDock({ home }: { home: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const keyword = home ? "" : params.get("q") || "";
  const platforms = home ? "" : params.get("platforms") || "";
  const {
    homeBrowse,
    setHomeBrowse,
    searchPlatformList,
    selectedPlatformMap,
    updateSearchPlatformList,
    setSelectedPlatformMap,
  } = useSearchStore();
  const [configError, setConfigError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [scene, setScene] = useState<Scene | null>(null);

  useEffect(() => {
    let active = true;
    setConfigError(false);
    fetchApi<{ platformList: Platform[] }>("/api/config")
      .then(({ platformList }) => {
        if (active) updateSearchPlatformList(platformList);
      })
      .catch(() => {
        if (active) setConfigError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt, updateSearchPlatformList]);

  useEffect(() => {
    const codes = new Set(
      platforms.split(",").map((code) => (code === "lzzy" ? "lzzyz" : code))
    );
    setSelectedPlatformMap(
      Object.fromEntries(
        searchPlatformList
          .filter((item) => codes.has(item.code))
          .map((item) => [item.code, item])
      )
    );
  }, [platforms, searchPlatformList, setSelectedPlatformMap]);

  useEffect(() => {
    if (home) setScene(null);
  }, [home]);

  function go(value: string) {
    const codes = Object.values(selectedPlatformMap).flatMap((item) =>
      item ? [item.code] : []
    );
    const href = searchHref(value, codes);
    if (
      home &&
      !homeBrowse &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const image = document.querySelector<HTMLImageElement>(
        '[aria-roledescription="轮播图"] [data-active="true"] img'
      );
      if (image?.naturalWidth) {
        setScene({
          image: image.currentSrc,
          position: getComputedStyle(image).objectPosition,
        });
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    router.push(href, { scroll: false });
  }

  return (
    <>
      {scene && (
        <div
          className={styles.exitScene}
          data-waiting={home}
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && !home) setScene(null);
          }}
        >
          <img
            src={scene.image}
            alt=""
            style={{ objectPosition: scene.position }}
          />
        </div>
      )}
      <div
        className={styles.dock}
        data-home={home}
        data-position={home && !homeBrowse && !scene ? "center" : "top"}
      >
        <div className={styles.brand}>
          <Wordmark
            onHome={home && homeBrowse ? () => setHomeBrowse(false) : undefined}
          />
        </div>
        <SearchForm
          initialKeyword={keyword}
          home={home}
          configError={configError}
          onRetryConfig={() => setAttempt((n) => n + 1)}
          onSearch={go}
        />
      </div>
    </>
  );
}

export function SearchEntry() {
  const pathname = usePathname();
  return pathname === "/" || pathname === "/search" ? (
    <SearchDock home={pathname === "/"} />
  ) : null;
}
