import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import { memoryD1 } from "./helpers/d1";
import { seed } from "./helpers/seed";
import { recomputeAll } from "../src/jobs/derived";
import { localDate } from "../src/lib/time";
import { parseSnapshot } from "../src/web/pages";
import type { Env } from "../src/env";

const tz = "America/Vancouver";
const today = localDate(new Date(), tz);
const { raw, d1 } = memoryD1();
const env = { DB: d1, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
const ctx = { waitUntil: (p: Promise<unknown>) => { void p; }, passThroughOnException() {} } as unknown as ExecutionContext;
const count = (table: string) => (raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const postDelete = (headers: Record<string, string>) => app.fetch(new Request("http://localhost/delete", {
  method: "POST", body: new URLSearchParams({ scope: "all", confirm: "DELETE" }),
  headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
}), env, ctx);

beforeAll(async () => { seed(raw, today); await recomputeAll(d1, today, new Date().toISOString(), 90); });

describe("cross-site form posts are refused", () => {
  it("another site cannot delete everything", async () => {
    const before = count("daily_checkins");
    expect(before).toBeGreaterThan(0);
    expect((await postDelete({ origin: "https://evil.example" })).status).toBe(403);
    expect((await postDelete({ "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await postDelete({ referer: "https://evil.example/x" })).status).toBe(403);
    expect((await postDelete({})).status).toBe(403); // no Origin, no Sec-Fetch-Site, no Referer
    expect(count("daily_checkins")).toBe(before);
  });
  it("own forms still work (Origin, Sec-Fetch-Site, or Referer on old browsers)", async () => {
    const quick = (headers: Record<string, string>) => app.fetch(new Request("http://localhost/checkin/quick", {
      method: "POST", body: new URLSearchParams({ readiness: "4" }), headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
    }), env, ctx);
    expect((await quick({ origin: "http://localhost" })).status).toBe(303);
    expect((await quick({ "sec-fetch-site": "same-origin" })).status).toBe(303);
    expect((await quick({ referer: "http://localhost/" })).status).toBe(303);
  });
  it("Health Auto Export uploads are not affected (bearer token, no Origin)", async () => {
    const res = await app.fetch(new Request("http://localhost/ingest/hae", { method: "POST", body: "{}", headers: { "content-type": "text/plain" } }), env, ctx);
    expect(res.status).toBe(401); // reaches the token check, not the CSRF check
  });
  it("pages carry security headers and cannot be framed by other sites", async () => {
    const res = await app.fetch(new Request("http://localhost/"), env, ctx);
    expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("same-origin");
  });
});

describe("derived layer", () => {
  it("concurrent recomputes do not collide and give the same result as one", async () => {
    const now = new Date().toISOString();
    await recomputeAll(d1, today, now, 30);
    const once = raw.prepare("SELECT local_date, metric, value FROM daily_metrics ORDER BY local_date, metric").all();
    await Promise.all([recomputeAll(d1, today, now, 30), recomputeAll(d1, today, now, 30), recomputeAll(d1, today, now, 30)]);
    expect(raw.prepare("SELECT local_date, metric, value FROM daily_metrics ORDER BY local_date, metric").all()).toEqual(once);
  });
  it("a saved analysis that no longer parses is skipped", () => {
    expect(parseSnapshot("{not json")).toBeNull();
    expect(parseSnapshot('{"focus":1}')).toBeNull();
    expect(parseSnapshot('{"focus":[],"changes":[]}')).toEqual({ focus: [], changes: [] });
  });
});
