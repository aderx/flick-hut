import { FastAverageColor } from "fast-average-color";

export interface StillPalette {
  accent: string;
  leftEdge: string;
  rightEdge: string;
}

export const neutralPalette: StillPalette = {
  accent: "#c5cbc7",
  leftEdge: "#303936",
  rightEdge: "#2a302e",
};

const cache = new Map<string, StillPalette>();

export function readStillPalette(image: HTMLImageElement): StillPalette {
  const key = image.currentSrc || image.src;
  const saved = cache.get(key);
  if (saved) return saved;

  const sampler = new FastAverageColor();
  try {
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const half = Math.max(1, Math.floor(width / 2));
    const top = Math.floor(height * 0.84);
    const band = { top, height: height - top };
    const accent = sampler.getColor(image, {
      algorithm: "dominant",
      silent: true,
    });
    // 下缘左右分开取样，让片架上方的余光接续剧照两侧的实际颜色。
    const left = sampler.getColor(image, {
      ...band,
      width: half,
      silent: true,
    });
    const right = sampler.getColor(image, {
      ...band,
      left: half,
      width: width - half,
      silent: true,
    });
    if (accent.error || left.error || right.error) return neutralPalette;
    const colors = {
      accent: accent.hex,
      leftEdge: left.hex,
      rightEdge: right.hex,
    };
    cache.set(key, colors);
    return colors;
  } finally {
    sampler.destroy();
  }
}
