"use client";
import { useState, type CSSProperties } from "react";
import { Clapperboard, Play } from "lucide-react";
import { FavoriteButton } from "@/features/library/FavoriteButton";
import { libraryMovie } from "@/features/library/types";
import type { SearchVideoListItem } from "@/types";
import styles from "./ResultCard.module.css";

interface Props {
  item: SearchVideoListItem;
  onPlay: (trigger: HTMLButtonElement) => void;
  versions?: SearchVideoListItem[];
  landscape?: boolean;
}

export default function ResultCard({
  item,
  versions = [],
  onPlay,
  landscape = false,
}: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState("");
  const editions = [item, ...versions.filter((other) => other !== item)];
  const posters = editions.flatMap((entry) => [
    entry.vod_pic,
    entry.vod_pic_original,
  ]);
  const thumbs = editions.flatMap((entry) => [
    entry.vod_pic_thumb,
    entry.vod_pic_thumb_original,
  ]);
  const wides = editions.flatMap((entry) => [
    entry.vod_pic_slide,
    ...(entry.vod_pic_screenshot || "").split(
      /(?:\$\$\$|[#|,\n])\s*(?=https?:\/\/|\/\/)/i
    ),
  ]);
  const candidates = landscape
    ? [...wides, ...posters, ...thumbs]
    : [...posters, ...thumbs, ...wides];
  const image = candidates
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .find((url) => url && !failed.includes(url));
  const details = landscape
    ? [item.vod_remarks, item.type_name || item.vod_year]
    : [item.vod_year, item.type_name, item.vod_area || item.vod_lang];
  const hue = Array.from(item.vod_name).reduce(
    (value, ch) => (value * 17 + ch.charCodeAt(0)) % 360,
    0
  );
  const sources = new Set(versions.map((entry) => entry.platformCode)).size;

  return (
    <article
      className={styles.card}
      data-landscape={landscape}
      style={{ "--poster-hue": hue } as CSSProperties}
    >
      <button
        type="button"
        className={styles.open}
        onClick={(event) => onPlay(event.currentTarget)}
        aria-label={`播放 ${item.vod_name}，${item.platformName}`}
      >
        <span className={styles.frame}>
          <span className={styles.fallback} aria-hidden="true">
            <Clapperboard />
          </span>
          {image && (
            <img
              src={image}
              alt=""
              loading="lazy"
              decoding="async"
              data-ready={loaded === image}
              onLoad={() => setLoaded(image)}
              onError={() => setFailed((urls) => [...urls, image])}
            />
          )}
          {!landscape && (
            <>
              <span className={styles.grade}>
                {item.vod_remarks ||
                  (item.source.length > 1
                    ? `${item.source.length} 集`
                    : "正片")}
              </span>
              <span className={styles.origin}>
                {sources > 1 ? `${sources} 个片源` : item.platformName}
              </span>
            </>
          )}
          <span className={styles.play}>
            <Play size={17} fill="currentColor" />
          </span>
        </span>
        <span className={styles.title} title={item.vod_name}>
          {item.vod_name}
        </span>
        <span className={styles.meta}>
          {details.filter(Boolean).join(" · ") || item.platformName}
        </span>
      </button>
      <div className={styles.favorite}>
        <FavoriteButton movie={libraryMovie(item)} compact />
      </div>
    </article>
  );
}
