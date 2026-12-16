// A write that touches a day older than the default 10-day recompute window must still refresh that
// day's derived rows (daily_metrics, daily_load). Before the fix these all kept the old numbers.
import { beforeEach, describe, expect, it } from "vitest";
import app from "../src/index";
import { memoryD1 } from "./helpers/d1";
import { seed } from "./helpers/seed";
import { recomputeAll } from "../src/jobs/derived";
import { addDays, localDate } from "../src/lib/time";
import type { Env } from "../src/env";

const tz = "America/Vancouver";
const today = localDate(new Date(), tz);
const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
let raw: ReturnType<typeof memoryD1>["raw"];
let env: Env;
const post = (path: string, body: Record<string, string>) => app.fetch(new Request(`http://localhost${path}`, {
  method: "POST", body: new URLSearchParams(body), headers: { "content-type": "application/x-www-form-urlencoded", origin: "http://localhost" },
}), env, ctx);
const now = new Date().toISOString();
const bucket = { list: async () => ({ objects: [], truncated: false }), delete: async () => undefined } as unknown as R2Bucket;

beforeEach(async () => {
  const db = memoryD1();
  raw = db.raw;
  env = { DB: db.d1, RAW: bucket, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
  seed(raw, today);
  await recomputeAll(db.d1, today, now, 90);
});

describe("writes to days outside the 10-day window", () => {
  it("an RPE for a workout 12 days ago fills that day's training load", async () => {
    const day = addDays(today, -12);
    raw.prepare(`INSERT INTO workouts (id, name, category, start_utc, end_utc, local_date, duration_s, source_id, dedup_key, updated_at)
      VALUES ('old', 'Badminton', 'badminton_training', ?, ?, ?, 3600, 'hae', 'wk-old', ?)`).run(`${day}T20:00:00Z`, `${day}T21:00:00Z`, day, now);
    await recomputeAll(env.DB, today, now, 90);
    const html = await (await app.fetch(new Request("http://localhost/log"), env, ctx)).text();
    expect(html).toContain('name="rpe_old"'); // the page offers it
    expect((await post("/workouts/rpe", { rpe_old: "6" })).status).toBe(303);
    expect(raw.prepare("SELECT training_load FROM daily_load WHERE local_date = ?").get(day)).toEqual({ training_load: 360 });
  });

  it("deleting a quick entry from 20 days ago removes it from that day's metrics", async () => {
    const day = addDays(today, -20);
    raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, local_date, source_label, source_id, provenance, dedup_key, updated_at)
      VALUES ('waist', 'waist_circumference', 90, 'cm', ?, ?, '手动记录', 'quick', 'manual_measured', 'q|waist', ?)`).run(`${day}T20:00:00Z`, day, now);
    await recomputeAll(env.DB, today, now, 90);
    const metric = () => raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'waist_circumference' AND local_date = ?").get(day);
    expect(metric()).toEqual({ value: 90 });
    await post("/log/obs/waist/delete", {});
    expect(metric()).toBeUndefined();
  });

  it("deleting a meal from 15 days ago updates that day's meal count", async () => {
    const day = addDays(today, -15);
    raw.prepare("DELETE FROM meals WHERE local_date = ?").run(day);
    raw.prepare("INSERT INTO meals (id, local_date, slot, description, entry_method, created_at) VALUES ('m-old', ?, 'lunch', '面', 'form', ?)").run(day, now);
    await recomputeAll(env.DB, today, now, 90);
    await post("/log/meal/m-old/delete", {});
    expect(raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'meals_logged' AND local_date = ?").get(day)).toBeUndefined();
  });

  it("deleting a source's history removes its old days from daily metrics", async () => {
    const day = addDays(today, -60);
    expect(raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'steps' AND local_date = ?").get(day)).toBeDefined();
    expect((await post("/delete", { scope: "source:hae", confirm: "DELETE" })).status).toBe(200);
    expect(raw.prepare("SELECT COUNT(*) AS n FROM daily_metrics WHERE metric = 'steps'").get()).toEqual({ n: 0 });
  });

  it("a back-dated check-in 30 days ago reaches that day's metrics", async () => {
    const day = addDays(today, -30);
    await post("/checkin/quick", { local_date: day, readiness: "1" });
    expect(raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'readiness' AND local_date = ?").get(day)).toEqual({ value: 1 });
  });
});

describe("back-dating limits", () => {
  it("refuses entries dated more than 31 days back instead of rebuilding years", async () => {
    expect((await post("/checkin/quick", { local_date: "2000-01-01", readiness: "3" })).status).toBe(400);
    expect((await post("/log/quick", { local_date: addDays(today, -32), metric: "body_mass", value: "77" })).status).toBe(400);
    expect(raw.prepare("SELECT COUNT(*) AS n FROM daily_checkins WHERE local_date = '2000-01-01'").get()).toEqual({ n: 0 });
  });
  it("a source delete also clears derived days older than three years", async () => {
    const old = addDays(today, -1500);
    raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, local_date, source_label, source_id, provenance, dedup_key, updated_at)
      VALUES ('ancient', 'steps', 4000, 'count', ?, ?, 'iPhone', 'hae', 'device_measured', 'a|1', ?)`).run(`${old}T20:00:00Z`, old, now);
    await recomputeAll(env.DB, today, now, 1600, 2000);
    expect(raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'steps' AND local_date = ?").get(old)).toEqual({ value: 4000 });
    await post("/delete", { scope: "source:hae", confirm: "DELETE" });
    expect(raw.prepare("SELECT COUNT(*) AS n FROM daily_metrics WHERE metric = 'steps'").get()).toEqual({ n: 0 });
  });
});
