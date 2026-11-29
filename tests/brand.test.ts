import { describe, expect, it } from "vitest";
import app from "../src/index";
import type { Env } from "../src/env";

// No AUTH_MODE: these must load even when the Access check would refuse the request.
const env = { LOCAL_TIME_ZONE: "America/Vancouver" } as unknown as Env;
const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
const get = (path: string) => app.fetch(new Request(`http://localhost${path}`), env, ctx);
const PNG = [0x89, 0x50, 0x4e, 0x47];

describe("home-screen icon and manifest", () => {
  for (const [path, size] of [["/apple-touch-icon.png", 180], ["/icon-192.png", 192], ["/icon-512.png", 512], ["/icon-mask.png", 512]] as const) {
    it(`${path} is a ${size}px PNG served without login`, async () => {
      const res = await get(path);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("image/png");
      const bytes = new Uint8Array(await res.arrayBuffer());
      expect([...bytes.slice(0, 4)]).toEqual(PNG);
      const view = new DataView(bytes.buffer);
      expect([view.getUint32(16), view.getUint32(20)]).toEqual([size, size]);
    });
  }
  it("favicon.ico and icon.svg", async () => {
    expect((await get("/favicon.ico")).headers.get("content-type")).toBe("image/x-icon");
    expect(await (await get("/icon.svg")).text()).toContain("<svg");
  });
  it("manifest opens full-screen with a short Chinese name", async () => {
    const m = await (await get("/manifest.webmanifest")).json() as Record<string, unknown>;
    expect(m).toMatchObject({ short_name: "健康助手", display: "standalone", start_url: "/" });
    expect((m.icons as { purpose?: string }[]).some((i) => i.purpose === "maskable")).toBe(true);
  });
});
