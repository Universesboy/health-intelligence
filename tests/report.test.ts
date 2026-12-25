import { describe, expect, it } from "vitest";
import { buildStage, reportFrom, type ReportInput } from "../src/lib/report";
import { addDays } from "../src/lib/time";
import type { Point, Series } from "../src/lib/insights";
import { recomputeAll, rebuildIfOutdated, DERIVED_VERSION } from "../src/jobs/derived";
import app from "../src/index";
import { memoryD1 } from "./helpers/d1";
import { localDate } from "../src/lib/time";
import type { Env } from "../src/env";

const today = "2026-12-24";
const run = (from: number, to: number, v: number | ((i: number) => number)): Point[] => {
  const out: Point[] = []; for (let i = from; i >= to; i--) out.push({ date: addDays(today, -i), value: typeof v === "number" ? v : v(i) }); return out;
};
const input = (series: Series, extra: Partial<ReportInput> = {}): ReportInput => ({ today, series, workSince: null, workUntil: null, ...extra });
const metric = (r: ReturnType<typeof buildStage>, k: string) => r.metrics.find((m) => m.metric === k)!;

describe("staged report", () => {
  it("no data: says so in every stage, never a zero", () => {
    for (const s of ["short", "mid", "long"] as const) {
      const r = buildStage(s, input({}));
      expect(r.headline).toContain("还没有数据"); expect(r.findings).toEqual([]);
      expect(r.metrics.every((m) => m.value === null && !m.ready && m.unlock)).toBe(true);
    }
  });
  it("short term shows numbers from day one and a summary from day three", () => {
    const one = metric(buildStage("short", input({ sleep_hours_device: run(0, 0, 6) })), "sleep");
    expect([one.value, one.ready, one.unlock]).toEqual([6, false, "再有 2 天就能给出小结"]);
    const three = buildStage("short", input({ sleep_hours_device: run(2, 0, 6) }));
    expect(three.headline).toContain("平均每晚只睡 6 小时");
    expect(metric(three, "sleep")).toMatchObject({ ready: true, preliminary: true, tone: "watch" });
    expect(three.action?.title).toContain("早 30 分钟上床");
  });
  it("uses the personal baseline only once 14 earlier days exist", () => {
    expect(metric(buildStage("short", input({ hrv_sdnn: run(19, 0, 60) })), "hrv_sdnn")).toMatchObject({ preliminary: true }); // 13 earlier days
    const m = metric(buildStage("short", input({ hrv_sdnn: run(20, 0, (i) => (i > 6 ? 60 : 48)) })), "hrv_sdnn");
    expect(m).toMatchObject({ preliminary: false, tone: "watch", delta: -12 }); expect(m.reading).toContain("平常（60）");
  });
  it("sleeping too little as usual is still flagged", () => {
    expect(metric(buildStage("short", input({ sleep_hours_device: run(34, 0, 6) })), "sleep").tone).toBe("watch");
  });
  it("leaves today out of additive metrics", () => {
    expect(metric(buildStage("short", input({ steps: [...run(7, 1, 10_000), ...run(0, 0, 200)] })), "steps").value).toBe(10_000);
  });
  it("teaching: days without lessons count as zero only where Coachchalk covers them", () => {
    const s = { coaching_minutes: run(27, 1, (i) => (i % 7 === 0 ? 420 : 0)).filter((p) => p.value) };
    const m = metric(buildStage("mid", input(s, { workSince: addDays(today, -14), workUntil: today })), "teaching");
    expect(m.buckets.map((b) => b.value)).toEqual([null, null, 7, 7]);
    expect(m.ready).toBe(true); expect(m.reading).toContain("基本稳定");
    expect(metric(buildStage("mid", input(s)), "teaching").value).toBeNull();
  });
  it("mid term: two weeks with three days are enough, and more lessons with less sleep are joined", () => {
    const sleep = [...run(26, 24, 7.6), ...run(3, 1, 6.4)];
    const lessons = run(28, 1, (i) => (i > 14 ? 60 : 120));
    const r = buildStage("mid", input({ sleep_hours_device: sleep, coaching_minutes: lessons }, { workSince: addDays(today, -28), workUntil: today }));
    expect(r.findings[0]!.title).toBe("课多了，同时睡得少了"); expect(r.findings[0]!.detail).toContain("不一定是因果");
    expect(r.findings.filter((f) => f.metric === "sleep")).toHaveLength(1);
  });
  it("long term: two months with eight days", () => {
    const m = metric(buildStage("long", input({ resting_heart_rate: [...run(70, 60, 60), ...run(12, 0, 54)] })), "resting_heart_rate");
    expect(m).toMatchObject({ ready: true, delta: -6, tone: "good" }); expect(m.buckets).toHaveLength(12);
    expect(metric(buildStage("long", input({ resting_heart_rate: run(5, 0, 54) })), "resting_heart_rate").unlock).toContain("每月至少 8 天");
  });
  it("data that stopped weeks or months ago is dated, and drives neither headline nor advice", () => {
    const mid = buildStage("mid", input({ sleep_hours_device: [...run(27, 21, 7.5), ...run(20, 14, 6.3)] }));
    expect(mid.action).toBeNull(); expect(mid.findings).toEqual([]); expect(metric(mid, "sleep")).toMatchObject({ ready: false, tone: "neutral" });
    expect(metric(mid, "sleep").reading).toContain("数据只到 12 月 10 日");
    const long = buildStage("long", input({ resting_heart_rate: run(357, 300, (i) => (i > 328 ? 58 : 62)) }));
    expect(long.action).toBeNull(); expect(long.findings).toEqual([]);
  });
  it("names where the comparison starts instead of calling old months recent", () => {
    const m = metric(buildStage("long", input({ hrv_sdnn: [...run(300, 285, 70), ...run(250, 235, 72), ...run(20, 0, 50)] })), "hrv_sdnn");
    expect(m.reading).toMatch(/12月起对比之前/);
  });
  it("never compares watch nights with written ones", () => {
    const s = { sleep_hours_self: run(34, 7, 8), sleep_hours_device: run(6, 0, 7.1) };
    const m = metric(buildStage("short", input(s)), "sleep");
    expect(m).toMatchObject({ preliminary: true, delta: null, tone: "good" }); expect(m.value).toBeCloseTo(7.1);
    expect(metric(buildStage("mid", input(s)), "sleep").value).toBe(8); // the watch has one week: the written nights are the only trend
    expect(metric(buildStage("short", input({ sleep_hours_self: run(6, 0, 8) })), "sleep").value).toBe(8);
  });
  it("old watch nights do not hide the nights written now", () => {
    const long = metric(buildStage("long", input({ sleep_hours_device: run(330, 270, 7.5), sleep_hours_self: run(100, 0, 6) })), "sleep");
    expect(long).toMatchObject({ ready: true, value: 6 });
    expect(metric(buildStage("short", input({ sleep_hours_device: run(60, 21, 7), sleep_hours_self: run(1, 0, 6) })), "sleep")).toMatchObject({ n: 2, value: 6 });
  });
  it("without enough nights of either kind, the one being recorded now is shown", () => {
    const long = metric(buildStage("long", input({ sleep_hours_device: run(260, 200, 7.5), sleep_hours_self: run(11, 0, 6) })), "sleep");
    expect(long).toMatchObject({ n: 12, value: 6 }); expect(long.reading).not.toContain("数据只到");
    expect(metric(buildStage("mid", input({ sleep_hours_self: run(26, 20, 8), sleep_hours_device: run(4, 0, 6.5) })), "sleep")).toMatchObject({ n: 5, value: 6.5 });
  });
  it("after a gap only the last months count as now, and a fresh restart is not called stopped", () => {
    const back = buildStage("long", input({ sleep_hours_device: [...run(350, 300, 8), ...run(295, 270, 5), ...run(15, 0, 7.5)] }));
    expect(back.action).toBeNull(); expect(metric(back, "sleep").level).toBe(7.5);
    const fresh = metric(buildStage("long", input({ resting_heart_rate: [...run(200, 70, 60), ...run(4, 0, 58)] })), "resting_heart_rate");
    expect(fresh).toMatchObject({ ready: false, reading: "最近记录偏少，只有 5 天", unlock: "这个月再有 3 天就能继续看变化" });
  });
  it("title, badge and detail agree", () => {
    const noisy = [48, 52, 60, 68, 72];
    const r = buildStage("short", input({ hrv_sdnn: run(34, 0, (i) => (i > 6 ? noisy[i % 5]! : 52)) }));
    expect(metric(r, "hrv_sdnn")).toMatchObject({ moved: false, tone: "neutral" }); expect(r.findings[0]!.title).toBe("HRV 平均 52 ms");
    const weeks = buildStage("mid", input({ sleep_hours_device: run(27, 0, (i) => (i > 20 ? 7.2 : i > 13 ? 7.1 : 6.9)) }));
    expect(weeks.headline).toContain("最近平均每晚只睡 6.9 小时");
    expect(metric(buildStage("short", input({ sleep_hours_device: run(6, 0, 6.96) })), "sleep").tone).toBe("good"); // shown as 7
  });
  it("weight is judged by the distance to the target", () => {
    const tone = (after: number) => metric(buildStage("mid", input({ body_mass: run(27, 0, (i) => (i > 13 ? 71 : after)) }, { targetWeightKg: 70 })), "body_mass").tone;
    expect([tone(70), tone(67.5), tone(73)]).toEqual(["good", "watch", "watch"]);
  });
  it("loads far enough back on the first of a month", () => {
    expect(reportFrom("2026-12-01")).toBe("2025-12-01"); expect(reportFrom("2026-12-24")).toBe("2026-01-01");
  });
});

describe("whole-week uploads (seen 2026-11-28 to 12-05)", () => {
  const tz = "America/Vancouver"; const now = localDate(new Date(), tz); const day = addDays(now, -30);
  const setup = () => {
    const { raw, d1 } = memoryD1(); const stamp = new Date().toISOString();
    raw.prepare("INSERT INTO sources (id, kind, name, token_sha256, created_at, last_seen_at) VALUES ('hae','health_auto_export','iPhone','x',?,?)").run(stamp, stamp);
    const batch = raw.prepare("INSERT INTO ingest_batches (id, source_id, received_at, payload_sha256, bytes, r2_key, status) VALUES (?, 'hae', ?, ?, 1, ?, 'processed')");
    batch.run("good", "2026-01-01T00:00:00Z", "a", "a"); batch.run("week", stamp, "b", "b");
    const obs = raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, local_date, source_label, source_id, provenance, dedup_key, batch_id, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'hae', 'device_measured', ?, ?, ?)`);
    const add = (m: string, v: number, src: string, b: string | null, d = day) => obs.run(crypto.randomUUID(), m, v, "u", `${d}T20:00:00Z`, d, src, `${m}|${src}|${d}`, b, stamp);
    add("steps", 9000, "hourly", "good"); add("resting_heart_rate", 58, "hourly", "good"); add("body_mass", 70, "手动记录", null);
    add("steps", 96287, "week", "week"); add("basal_energy", 12590, "week", "week"); add("resting_heart_rate", 40, "week", "week");
    return { raw, d1 };
  };
  const value = (raw: ReturnType<typeof memoryD1>["raw"], m: string) => (raw.prepare("SELECT value FROM daily_metrics WHERE metric = ? AND local_date = ?").get(m, day) as { value: number } | undefined)?.value;

  it("are left out of every daily value, and nothing is deleted", async () => {
    const { raw, d1 } = setup(); await recomputeAll(d1, now, new Date().toISOString(), 60);
    expect([value(raw, "steps"), value(raw, "basal_energy"), value(raw, "resting_heart_rate"), value(raw, "body_mass")]).toEqual([9000, undefined, 58, 70]);
    expect((raw.prepare("SELECT COUNT(*) AS n FROM observations").get() as { n: number }).n).toBe(6);
  });
  it("stay out after hourly data has replaced the row that gave them away", async () => {
    const { raw, d1 } = setup(); const at = new Date().toISOString(); await recomputeAll(d1, now, at, 60);
    raw.prepare("UPDATE observations SET value = 70, batch_id = 'good' WHERE metric = 'basal_energy'").run();
    await recomputeAll(d1, now, at, 60);
    expect([value(raw, "steps"), value(raw, "basal_energy")]).toEqual([9000, 70]);
  });
  it("a day-by-day history with one 65,000-step day is kept, a lone 65,000 total is not", async () => {
    const { raw, d1 } = setup(); raw.exec("DELETE FROM observations");
    const put = (d: string, v: number, b: string) => raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, utc_offset_min, local_date, source_id, provenance, dedup_key, batch_id, updated_at)
      VALUES (?, 'steps', ?, 'count', ?, -420, ?, 'hae', 'device_measured', ?, ?, 'x')`).run(crypto.randomUUID(), v, `${d}T07:00:00.000Z`, d, `${d}|${b}`, b);
    for (let i = 30; i > 20; i--) put(addDays(now, -i), i === 30 ? 65000 : 8000, "good");
    await recomputeAll(d1, now, new Date().toISOString(), 60); expect(value(raw, "steps")).toBe(65000);
    raw.exec(`UPDATE observations SET batch_id = 'later' WHERE value < 65000`); // the next upload took over the other days
    await recomputeAll(d1, now, new Date().toISOString(), 60); expect(value(raw, "steps")).toBe(65000);
    raw.exec("DELETE FROM observations"); raw.exec("UPDATE ingest_batches SET grouping = NULL"); put(day, 65000, "week");
    await recomputeAll(d1, now, new Date().toISOString(), 60); expect(value(raw, "steps")).toBeUndefined();
  });
  it("hours named after different devices add up; the same hour, a day total or single samples are not counted twice", async () => {
    const { raw, d1 } = setup(); const at = new Date().toISOString();
    raw.exec("INSERT INTO ingest_batches (id, source_id, received_at, payload_sha256, bytes, r2_key, status, grouping) VALUES ('daily', 'hae', 'x', 'd', 1, 'd', 'processed', 'days')");
    const load = async (rows: [string, number, string, (string | null)?, number?][]) => {
      raw.exec("DELETE FROM observations"); raw.exec("UPDATE ingest_batches SET grouping = 'hours' WHERE id = 'good'");
      rows.forEach(([t, v, src, batch = "good", offset = -420], i) => raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, utc_offset_min, local_date, source_label, source_id, provenance, dedup_key, batch_id, updated_at)
        VALUES (?, 'steps', ?, 'count', ?, ?, ?, ?, 'hae', 'device_measured', ?, ?, 'x')`).run(crypto.randomUUID(), v, `${day}T${t}:00.000Z`, offset, day, src, `k${i}`, batch));
      await recomputeAll(d1, now, at, 60); return value(raw, "steps");
    };
    expect(await load([["17:00", 1000, "Watch"], ["18:00", 2000, "iPhone|Watch"], ["19:00", 500, "iPhone"]])).toBe(3500);
    expect(await load([["17:00", 1000, "Watch"], ["17:00", 900, "iPhone"], ["18:00", 2000, "Watch"]])).toBe(3000);
    // A day total never adds to the hours, whichever is larger; a busy midnight hour is just an hour.
    expect(await load([["07:00", 3000, "Watch|iPhone", "daily"], ["17:00", 5000, "Watch"], ["18:00", 4000, "Watch"]])).toBe(9000);
    expect(await load([["07:00", 8000, "Watch|iPhone", "daily"], ["17:00", 5000, "Watch"]])).toBe(8000);
    expect(await load([["07:00", 1500, "Watch"], ["15:00", 400, "Watch"]])).toBe(1900);
    // Hours of a half-hour time zone; and a typed entry neither breaks the hours nor adds to them.
    expect(await load([["03:30", 1000, "Watch", "good", 330], ["04:30", 2000, "iPhone|Watch", "good", 330]])).toBe(3000);
    expect(await load([["17:00", 300, "App"], ["18:00", 300, "App|Watch"], ["18:20", 500, "手动", null]])).toBe(600);
    expect(await load([["17:03", 1000, "Watch"], ["17:05", 900, "iPhone"], ["18:10", 2000, "Watch"]])).toBe(3000);
  });
  it("rows left behind by a deleted upload are not used", async () => {
    const { raw, d1 } = setup(); const at = new Date().toISOString(); await recomputeAll(d1, now, at, 60);
    raw.exec("DELETE FROM ingest_batches WHERE id = 'week'"); await recomputeAll(d1, now, at, 60);
    expect(value(raw, "steps")).toBe(9000);
  });
  it("an upload is judged only once it is completely stored", async () => {
    const { raw, d1 } = setup(); raw.exec("UPDATE ingest_batches SET status = 'queued' WHERE id = 'week'");
    const verdict = () => (raw.prepare("SELECT grouping AS g FROM ingest_batches WHERE id = 'week'").get() as { g: string | null }).g;
    await recomputeAll(d1, now, new Date().toISOString(), 60); expect(verdict()).toBeNull();
    raw.exec("UPDATE ingest_batches SET status = 'processed'"); await recomputeAll(d1, now, new Date().toISOString(), 60); expect(verdict()).toBe("coarse");
  });
  it("history written by the old rules is rebuilt once", async () => {
    const { raw, d1 } = setup();
    raw.prepare("INSERT INTO daily_metrics VALUES (?, 'steps', 96287, 'count', 1, 'x')").run(day);
    expect(await rebuildIfOutdated(d1, now, new Date().toISOString())).toBe(true); expect(value(raw, "steps")).toBe(9000);
    expect(await rebuildIfOutdated(d1, now, new Date().toISOString())).toBe(false);
    expect(raw.prepare("SELECT run_key FROM job_runs WHERE job = 'derived_rebuild'").get()).toEqual({ run_key: `v${DERIVED_VERSION}` });
  });
  it("the app says the grouping is wrong", async () => {
    const { raw, d1 } = setup(); await recomputeAll(d1, now, new Date().toISOString(), 60);
    const env = { DB: d1, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
    const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
    for (const path of ["/", "/report", "/connect"]) expect(await (await app.fetch(new Request(`http://localhost${path}`), env, ctx)).text()).toContain("整周合计");
    // A second automation that is fine must not hide that the first one is not.
    raw.prepare("INSERT INTO ingest_batches (id, source_id, received_at, payload_sha256, bytes, r2_key, status, grouping) VALUES ('fine', 'hae', ?, 'c', 1, 'c', 'processed', 'hours')").run(new Date(Date.now() + 1000).toISOString());
    expect(await (await app.fetch(new Request("http://localhost/connect"), env, ctx)).text()).toContain("整周合计");
  });
  it("today's steps so far are not called below usual", async () => {
    const { raw, d1 } = memoryD1();
    raw.prepare("INSERT INTO daily_metrics VALUES (?, 'steps', 300, 'count', 1, 'x')").run(now);
    raw.prepare("INSERT INTO baselines (metric, as_of_date, window_days, median, mad, n, computed_at) VALUES ('steps', ?, 28, 9000, 500, 20, 'x')").run(now);
    const env = { DB: d1, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
    const html = await (await app.fetch(new Request("http://localhost/"), env, { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext)).text();
    expect(html).toContain("今天到目前"); expect(html).toContain("平常全天 9,000"); expect(html).not.toContain("↓ 平常 9,000");
  });
});

describe("load before the first record", () => {
  it("is unknown, not a rest day", async () => {
    const { raw, d1 } = memoryD1(); const now = "2026-12-24"; const stamp = "2026-12-24T20:00:00Z";
    for (let i = 9; i >= 0; i--) {
      const d = addDays(now, -i);
      raw.prepare("INSERT INTO work_daily VALUES (?, 120, 0, 0, 0, 120, 2, 120, 1, ?)").run(d, stamp);
      raw.prepare("INSERT INTO daily_checkins (local_date, coaching_intensity, updated_at) VALUES (?, 5, ?)").run(d, stamp);
    }
    await recomputeAll(d1, now, stamp);
    expect(raw.prepare("SELECT acute_7, chronic_28 FROM daily_load WHERE local_date = ?").get(now)).toEqual({ acute_7: 600, chronic_28: null });
  });
});
