import type { Hono } from "hono";
import type { AppEnv } from "../lib/auth";
import { BRAND_PNGS } from "./brand-assets";
import { ICON_SVG, manifest } from "./brand";
import { ASSETS } from "./html";

const decode = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
const FILES = Object.fromEntries(Object.entries(BRAND_PNGS).map(([name, b64]) => [name, decode(b64)]));
// A day in caches; iOS copies the home-screen icon once when it is added, so this never sticks for long.
const CACHE = "public, max-age=86400";

export function registerBrandRoutes(app: Hono<AppEnv>) {
  for (const [name, bytes] of Object.entries(FILES)) {
    const type = name.endsWith(".ico") ? "image/x-icon" : "image/png";
    app.get(`/${name}`, () => new Response(bytes, { headers: { "content-type": type, "cache-control": CACHE } }));
  }
  // Fingerprinted URL: a new build gets a new path, so the old file can be cached for good.
  for (const a of Object.values(ASSETS)) {
    app.get(a.path, () => new Response(a.body, { headers: { "content-type": a.type, "cache-control": "public, max-age=31536000, immutable" } }));
  }
  // Older iOS versions probe this name when no link tag is found.
  app.get("/apple-touch-icon-precomposed.png", (c) => c.redirect("/apple-touch-icon.png", 301));
  app.get("/icon.svg", () => new Response(ICON_SVG, { headers: { "content-type": "image/svg+xml", "cache-control": CACHE } }));
  app.get("/manifest.webmanifest", () => new Response(JSON.stringify(manifest()), {
    headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" },
  }));
}
