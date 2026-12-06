import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import { memoryD1 } from "./helpers/d1";
import { seed } from "./helpers/seed";
import { recomputeAll } from "../src/jobs/derived";
import { localDate, localStamp } from "../src/lib/time";
import { baselineTone } from "../src/lib/insights";
import { ASSETS } from "../src/web/html";
import { loadChart } from "../src/web/charts";
import type { Env } from "../src/env";

const tz = "America/Vancouver";
const today = localDate(new Date(), tz);
const { raw, d1 } = memoryD1();
const env = { DB: d1, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
const ctx = { waitUntil: (p: Promise<unknown>) => { void p; }, passThroughOnException() {} } as unknown as ExecutionContext;
const get = async (path: string) => (await app.fetch(new Request(`http://localhost${path}`), env, ctx)).text();
const post = (path: string, body: Record<string, string>, headers: Record<string, string> = {}) => app.fetch(new Request(`http://localhost${path}`, {
  method: "POST", body: new URLSearchParams(body), headers: { "content-type": "application/x-www-form-urlencoded", origin: "http://localhost", ...headers },
}), env, ctx);

beforeAll(async () => {
  seed(raw, today);
  raw.prepare("INSERT INTO ingest_batches (id, source_id, received_at, payload_sha256, bytes, r2_key, status) VALUES ('ux-b1', 'quick', '2026-07-01T03:30:00.000Z', 'x', 10, 'k', 'processed')").run();
  await recomputeAll(d1, today, new Date().toISOString(), 90);
});

describe("check-in saves on tap", () => {
  it("a one-field save answers with the local time it was saved", async () => {
    const res = await post("/checkin/quick", { local_date: today, readiness: "4" }, { accept: "application/json" });
    expect(res.status).toBe(200);
    const body = await res.json() as { ok: boolean; savedAt: string };
    expect(body.ok).toBe(true);
    expect(body.savedAt).toMatch(/^\d{2}:\d{2}$/);
    expect(raw.prepare("SELECT readiness FROM daily_checkins WHERE local_date = ?").get(today)).toEqual({ readiness: 4 });
  });
  it("without JavaScript the form still redirects and the page says it saved", async () => {
    const res = await post("/checkin/quick", { local_date: today, sleep_quality: "3" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/?saved=1");
    expect(await get("/?saved=1")).toContain("已保存");
  });
  it("never redirects to another site", async () => {
    for (const back of ["//evil.example/x", "/\\evil.example", "https://evil.example", "/\t/evil.example", "/\n/evil.example", "/.//evil.example", "/..//evil.example", "/%2e//evil.example"]) {
      const res = await post("/checkin/quick", { local_date: today, readiness: "3", back });
      expect(res.headers.get("location")).toBe("/?saved=1");
    }
    expect((await post("/checkin/quick", { local_date: today, readiness: "3", back: "/trends#load" })).headers.get("location")).toBe("/trends#load");
  });
  it("the Today page marks the one-tap choices for autosave", async () => {
    const html = await get("/");
    expect(html).toContain("data-autosave");
    expect(html).toContain('<fieldset class="scale" data-autosave-field><legend>恢复感受');
  });
});

describe("times are local, never UTC", () => {
  it("formats in the configured zone", () => {
    expect(localStamp("2026-07-01T03:30:00.000Z", tz, new Date("2026-08-01T00:00:00Z"))).toBe("06-30 20:30");
    expect(localStamp("2025-12-05T18:00:00.000Z", tz, new Date("2026-12-05T18:00:00Z"))).toBe("2025-12-05 10:00");
    expect(localStamp(null, tz)).toBe("—");
  });
  it("/privacy shows the sharing grant and reads in local time", async () => {
    raw.prepare("INSERT OR REPLACE INTO app_grants (app, granted_at, revoked_at) VALUES ('time-pilot', '2026-07-01T03:30:00.000Z', NULL)").run();
    raw.prepare("INSERT INTO data_access_log (id, app, at, purpose, range_from, range_to, result, days) VALUES ('r1', 'time-pilot', '2026-07-01T03:30:00.000Z', 'plan', NULL, NULL, 'ok', 1)").run();
    const html = await get("/privacy");
    expect(html).not.toMatch(/UTC/);
    expect(html).toContain("06-30 20:30");
  });
  for (const path of ["/", "/data", "/sources", "/import"]) {
    it(`${path} shows no UTC`, async () => { expect(await get(path)).not.toMatch(/UTC/); });
  }
});

describe("baseline colours follow what is good for you", () => {
  it("more sleep is good, a higher resting heart rate is a watch, teaching minutes have no direction", () => {
    expect(baselineTone("sleep_hours_self", 0.8)).toBe("good");
    expect(baselineTone("steps", -2000)).toBe("watch");
    expect(baselineTone("resting_heart_rate", 4)).toBe("watch");
    expect(baselineTone("coaching_minutes", -60)).toBe("neutral");
  });
  it("weight follows the target when there is one", () => {
    expect(baselineTone("body_mass", -0.8, -3)).toBe("good");
    expect(baselineTone("body_mass", 0.8, -3)).toBe("watch");
    expect(baselineTone("body_mass", 0.8, null)).toBe("neutral");
  });
});

describe("stylesheet and script are cached files", () => {
  it("pages link fingerprinted assets that are served with a long cache", async () => {
    const html = await get("/");
    expect(html).not.toContain("<style>");
    const css = html.match(/href="(\/assets\/app-[0-9a-f]{8}\.css)"/)?.[1];
    const js = html.match(/src="(\/assets\/app-[0-9a-f]{8}\.js)"/)?.[1];
    expect(css && js).toBeTruthy();
    for (const [path, type] of [[css!, "text/css"], [js!, "text/javascript"]] as const) {
      const res = await app.fetch(new Request(`http://localhost${path}`), env, ctx);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain(type);
      expect(res.headers.get("cache-control")).toContain("immutable");
    }
  });
  it("a page from another deploy still gets styles and script, not cached", async () => {
    const res = await app.fetch(new Request("http://localhost/assets/app-00000000.css"), env, ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const js = await app.fetch(new Request("http://localhost/assets/app-00000000.js"), env, ctx);
    expect(js.headers.get("content-type")).toContain("text/javascript");
    expect(await js.text()).toBe(ASSETS.js.body);
    expect((await app.fetch(new Request("http://localhost/assets/evil.html"), env, ctx)).status).toBe(404);
  });
  it("the shell script offers 有新版本，点击刷新 without reloading by itself", () => {
    const js = ASSETS.js.body;
    expect(() => new Function(js)).not.toThrow();
    expect(js).toContain("update-bar");
    expect(js).toContain("r.redirected");
    expect(ASSETS.css.body).toContain(".update-bar{");
  });
  it("the shell script carries the chart readout, and every load day (rest days too) can be read", () => {
    expect(ASSETS.js.body).toContain("chart-readout");
    const svg = loadChart([
      { date: "2026-12-01", coachingLoad: 300, trainingLoad: 0, acute7: null },
      { date: "2026-12-02", coachingLoad: 0, trainingLoad: 0, acute7: null },
      { date: "2026-12-03", coachingLoad: null, trainingLoad: 0, acute7: null },
    ], "2026-12-01", "2026-12-03");
    expect(svg.match(/data-d="/g)?.length).toBe(3);
    expect(svg).toContain('data-d="2026-12-02" data-t="教学负荷 0，训练负荷 0"');
    expect(svg).toContain("教学缺少强度");
  });
  it("chart marks carry the day and value for the touch readout", async () => {
    const html = await get("/trends");
    expect(html).toMatch(/<svg class="chart" tabindex="0"/);
    expect(html).toMatch(/data-x="[\d.]+" data-d="\d{4}-\d{2}-\d{2}" data-t="[^"]+"/);
  });
});

describe("dark theme follows the phone", () => {
  it("declares both schemes, a dark token block and a theme colour for each", async () => {
    const html = await get("/");
    expect(html).toContain('<meta name="theme-color" content="#121915" media="(prefers-color-scheme: dark)">');
    expect(ASSETS.css.body).toContain("color-scheme:light dark");
    const start = ASSETS.css.body.indexOf("@media (prefers-color-scheme:dark){:root{");
    expect(start).toBeGreaterThanOrEqual(0);
    const dark = ASSETS.css.body.slice(start, ASSETS.css.body.indexOf("}}", start));
    for (const token of ["--color-bg:#121915", "--color-surface:#1a231e", "--color-text:#eceee4", "--color-brand-ink:#c8f169", "--color-on-danger:#1a0f0d"]) expect(dark).toContain(token);
  });
});
