"use client";
import { LoaderCircle, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLibrary } from "./LibraryProvider";
import { LibraryMovie } from "./types";

export function FavoriteButton({
  movie,
  compact = false,
}: {
  movie: LibraryMovie;
  compact?: boolean;
}) {
  const { favorites, loading, toggleFavorite } = useLibrary();
  const [pending, setPending] = useState(false);
  const active = favorites.some((item) => item.id === movie.id);
  return (
    <button
      type="button"
      disabled={loading || pending}
      aria-pressed={active}
      aria-label={`${active ? "取消收藏" : "收藏"} ${movie.title}`}
      title={active ? "取消收藏" : "收藏"}
      onClick={async () => {
        setPending(true);
        try {
          await toggleFavorite(movie);
        } catch (cause) {
          toast.error(cause instanceof Error ? cause.message : "操作失败");
        } finally {
          setPending(false);
        }
      }}
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border px-3 text-xs backdrop-blur-md transition disabled:opacity-40 ${
        active
          ? "border-cyan-300/40 bg-cyan-300/15 text-cyan-200"
          : "border-white/15 bg-black/60 text-zinc-300 hover:border-cyan-300/50 hover:text-cyan-200"
      }`}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : (
        <Star className={`size-4 ${active ? "fill-current" : ""}`} />
      )}
      {!compact && (active ? "已收藏" : "收藏")}
    </button>
  );
}
