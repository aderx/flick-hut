import { openFilms, openPlatform } from "./open-films";

export function FilmCredit({ code, id }: { code: string; id: number }) {
  const film =
    code === openPlatform.code &&
    openFilms.find((entry) => entry.vod_id === id);
  if (!film) return null;
  return (
    <p className="mt-4 text-xs leading-6 text-zinc-400">
      影片与剧照 © Blender Foundation ·{" "}
      <a
        className="underline underline-offset-2"
        href={film.project}
        target="_blank"
        rel="noreferrer"
      >
        {film.vod_en}
      </a>
      {" · "}
      <a
        className="underline underline-offset-2"
        href="https://creativecommons.org/licenses/by/3.0/"
        target="_blank"
        rel="noreferrer"
      >
        CC BY 3.0
      </a>
    </p>
  );
}
