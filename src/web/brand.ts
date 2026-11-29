// Coach Health logo ("羽球之心"): a shuttlecock whose cork is a heart, Chalk lime on Board green.
// One source of truth for every place the logo shows up: the app header, the browser tab, the iPhone
// home-screen icon and the PWA manifest. PNGs are rendered from these SVGs by scripts/build-icons.mjs
// into brand-assets.ts; rerun it after changing anything here.

export const BRAND = {
  name: "Coach Health 健康助手",
  shortName: "健康助手", // home-screen label; 4 CJK characters never get truncated ("Coach Health" does)
  board: "#1E2A24",
  chalk: "#C8F169",
  paper: "#F3F1E7",
} as const;

const SKIRT = "M418 600 L606 600 L790 214 Q728 168 649 196 Q580 160 512 192 Q444 160 375 196 Q296 168 234 214 Z";
const HEART = "M512 872 C404 800 352 744 368 690 C384 636 462 626 512 680 C562 626 640 636 656 690 C672 744 620 800 512 872 Z";

export interface LogoOptions {
  /** Corner radius on the 1024 canvas. 0 for icons the OS masks itself (iOS, maskable). */
  radius?: number;
  /** Drop the outer feather ribs and the band; reads better at 32px and below. */
  simple?: boolean;
  /** Shrink the artwork towards the centre (1 = default). Maskable icons need ~0.8 to stay in the safe circle. */
  scale?: number;
}

export function logoSvg({ radius = 0, simple = false, scale = 1 }: LogoOptions = {}): string {
  const { board, chalk } = BRAND;
  const ribs = simple
    ? `<line x1="512" y1="610" x2="512" y2="190"/>`
    : `<line x1="512" y1="610" x2="512" y2="190"/><line x1="465" y1="610" x2="375" y2="200"/><line x1="559" y1="610" x2="649" y2="200"/><path d="M296 338 Q512 312 728 338" fill="none"/>`;
  // Artwork spans y 160–872; nudge up 4px so it sits on the optical centre of the tile.
  const t = scale === 1 ? "translate(0 -4)" : `translate(512 508) scale(${scale}) translate(-512 -512)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="${radius}" fill="${board}"/>`
    + `<g transform="${t}"><path d="${SKIRT}" fill="${chalk}" stroke="${chalk}" stroke-width="28" stroke-linejoin="round"/>`
    + `<g stroke="${board}" stroke-width="${simple ? 34 : 26}" stroke-linecap="round">${ribs}</g>`
    + `<path d="${HEART}" fill="${chalk}"/></g></svg>`;
}

/** Same rounding as an iOS icon (≈22.5%), for places where we draw the tile ourselves. */
export const TILE_RADIUS = 230;

/** SVG favicon for modern browsers. */
export const ICON_SVG = logoSvg({ radius: TILE_RADIUS, simple: true });

export function manifest() {
  return {
    name: BRAND.name,
    short_name: BRAND.shortName,
    description: "教练的个人健康助手：睡眠、训练负荷、饮食和身体指标",
    lang: "zh-CN",
    start_url: "/",
    scope: "/",
    id: "/",
    display: "standalone",
    background_color: BRAND.paper,
    theme_color: BRAND.paper,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
