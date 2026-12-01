import type { SearchVideoListItem } from "@/types";

export const openPlatform = { code: "blender", name: "开放电影" };

interface OpenFilm extends SearchVideoListItem {
  vod_en: string;
  vod_blurb: string;
  project: string;
  runtime: string;
}

const editions = [
  {
    id: 1,
    title: "钢铁之泪",
    original: "Tears of Steel",
    year: "2012",
    genre: "科幻",
    runtime: "12 分钟",
    slug: "tears-of-steel",
    director: "Ian Hubert",
    project: "https://mango.blender.org/",
    story:
      "阿姆斯特丹的旧教堂里，一群幸存者试图重演一段记忆，让失控的机器停止追杀人类。",
    url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
  },
  {
    id: 2,
    title: "辛特尔",
    original: "Sintel",
    year: "2010",
    genre: "奇幻",
    runtime: "15 分钟",
    slug: "sintel",
    director: "Colin Levy",
    project: "https://durian.blender.org/",
    story:
      "为了找回曾被自己救下的小龙，辛特尔穿过荒原与雪山，走进一座陌生的龙穴。",
    url: "https://archive.org/download/Sintel/sintel-2048-surround.mp4",
  },
  {
    id: 3,
    title: "大雄兔",
    original: "Big Buck Bunny",
    year: "2008",
    genre: "动画",
    runtime: "10 分钟",
    slug: "big-buck-bunny",
    director: "Sacha Goedegebure",
    project: "https://peach.blender.org/",
    story:
      "三只捣蛋的小动物打破了森林的宁静。这一次，那只一向温和的大兔子决定给它们上一课。",
    url: "https://archive.org/download/BigBuckBunny/big_buck_bunny_720p_h264.mov",
  },
];

export const openFilms: OpenFilm[] = editions.map((film) => ({
  platformCode: openPlatform.code,
  platformName: openPlatform.name,
  vod_id: film.id,
  vod_name: film.title,
  vod_en: film.original,
  vod_year: film.year,
  vod_pic: `/stills/${film.slug}.webp`,
  vod_director: film.director,
  vod_blurb: film.story,
  type_name: film.genre,
  vod_remarks: "正片",
  runtime: film.runtime,
  project: film.project,
  source: [{ name: "正片", url: film.url }],
}));

export function findOpenFilms(keyword: string) {
  const words = keyword.trim().toLowerCase().split(/\s+/);
  return openFilms.filter((film) => {
    const terms = [
      film.vod_name,
      film.vod_en,
      film.vod_director,
      film.type_name,
      film.platformName,
      "Blender",
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => terms.includes(word));
  });
}
