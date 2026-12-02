import { describe, expect, it } from "vitest";
import app, { TimePilotRecoveryFeed } from "../src/index";
import { classifyDay, readRecoveryFeed, setSharing, type DaySignals } from "../src/lib/recovery";
import { memoryD1 } from "./helpers/d1";
import { addDays } from "../src/lib/time";
import type { Env } from "../src/env";

const tz = "America/Vancouver";
const NOW = new Date("2026-12-01T20:00:00Z"); // 12:00 in Vancouver
const none: DaySignals = { sleepHours: null, sleepMedian: null, readiness: null, restingHr: null, restingHrBase: null, hrv: null, hrvBase: null, loadRatio: null };

function setup() {
  const { raw, d1 } = memoryD1();
  const metric = raw.prepare("INSERT INTO daily_metrics (local_date, metric, value, unit, samples, computed_at) VALUES (?, ?, ?, 'x', 1, 'now')");
  /** `count` days of `metric` = `value` ending the day before `date`. */
  const history = (name: string, date: string, value: number, count: number) => {
    for (let i = 1; i <= count; i++) metric.run(addDays(date, -i), name, value);
  };
  const env = { DB: d1, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
  return { raw, d1, env, metric, history };
}

describe("classifyDay", () => {
  it("needs at least two signals", () => {
    expect(classifyDay({ ...none, sleepHours: 7.5 }).level).toBe("insufficient");
    expect(classifyDay(none).level).toBe("insufficient");
  });
  it("good when everything is in range", () => {
    expect(classifyDay({ ...none, sleepHours: 7.5, sleepMedian: 7.4, readiness: 4 })).toEqual({ level: "good", reason: "睡眠和身体指标都在平时范围内" });
  });
  it("one flag is enough, and short sleep alone flags even with one signal", () => {
    expect(classifyDay({ ...none, sleepHours: 5.2 })).toEqual({ level: "watch", reason: "睡眠偏短" });
    expect(classifyDay({ ...none, sleepHours: 6.4, sleepMedian: 7.8, readiness: 4 }).reason).toBe("睡眠明显少于平时");
    expect(classifyDay({ ...none, sleepHours: 7.5, readiness: 2 }).reason).toBe("自评恢复较差");
    expect(classifyDay({ ...none, sleepHours: 7.5, restingHr: 60, restingHrBase: { median: 52, mad: 1 } }).reason).toBe("静息心率高于平时");
    expect(classifyDay({ ...none, sleepHours: 7.5, hrv: 30, hrvBase: { median: 45, mad: 3 } }).reason).toBe("HRV 低于平时");
    expect(classifyDay({ ...none, sleepHours: 7.5, loadRatio: 1.5 }).reason).toBe("最近一周负荷明显高于平时");
  });
  it("small deviations inside the noise do not flag", () => {
    expect(classifyDay({ ...none, restingHr: 55, restingHrBase: { median: 52, mad: 1 }, hrv: 40, hrvBase: { median: 45, mad: 3 } }).level).toBe("good");
  });
  it("reasons never carry numbers", () => {
    const r = classifyDay({ ...none, sleepHours: 4, readiness: 1, loadRatio: 2 });
    expect(r.reason).not.toMatch(/\d/);
  });
});

describe("recovery feed", () => {
  it("is off by default, refuses and logs the refusal", async () => {
    const { env, raw } = setup();
    const result = await readRecoveryFeed(env, { from: "2026-11-25", to: "2026-12-01", purpose: "test" }, NOW);
    expect(result).toMatchObject({ ok: false, code: "not_granted" });
    expect(raw.prepare("SELECT result, purpose FROM data_access_log").all()).toEqual([{ result: "not_granted", purpose: "test" }]);
  });

  it("returns one word and a reason per past day, nothing else", async () => {
    const { env, d1, raw, metric, history } = setup();
    await setSharing(d1, true, NOW);
    history("sleep_hours_device", "2026-11-29", 7.5, 20);
    metric.run("2026-11-30", "sleep_hours_device", 7.6);
    metric.run("2026-11-30", "readiness", 4);
    metric.run("2026-12-01", "sleep_hours_device", 5.9);
    metric.run("2026-12-01", "readiness", 3);
    const result = await readRecoveryFeed(env, { from: "2026-11-29", to: "2026-12-05" }, NOW);
    if (!result.ok) throw new Error(result.error);
    expect(result.timeZone).toBe(tz);
    // Future days are left out; a day with no data says so.
    expect(result.days).toEqual([
      { date: "2026-11-29", level: "insufficient", reason: "这天的记录太少，无法判断" },
      { date: "2026-11-30", level: "good", reason: "睡眠和身体指标都在平时范围内" },
      { date: "2026-12-01", level: "watch", reason: "睡眠明显少于平时" },
    ]);
    expect(JSON.stringify(result)).not.toMatch(/7\.6|5\.9|sleep_hours/);
    expect(raw.prepare("SELECT result, days FROM data_access_log").all()).toEqual([{ result: "ok", days: 3 }]);
  });

  it("compares each past day with its own 28 days, without stored baselines", async () => {
    const { env, d1, metric, history } = setup();
    await setSharing(d1, true, NOW);
    history("resting_heart_rate", "2026-11-10", 52, 20);
    metric.run("2026-11-10", "resting_heart_rate", 61);
    metric.run("2026-11-10", "sleep_hours_self", 7.5);
    const result = await readRecoveryFeed(env, { from: "2026-11-10", to: "2026-11-10" }, NOW);
    expect(result.ok && result.days[0]).toEqual({ date: "2026-11-10", level: "watch", reason: "静息心率高于平时" });
  });

  it("uses self-reported sleep and its baseline until the device baseline has formed", async () => {
    const { env, d1, metric, history } = setup();
    await setSharing(d1, true, NOW);
    history("sleep_hours_self", "2026-12-01", 8, 20);
    history("sleep_hours_device", "2026-12-01", 7.8, 3);
    metric.run("2026-12-01", "sleep_hours_device", 6.2);
    metric.run("2026-12-01", "sleep_hours_self", 6.3);
    metric.run("2026-12-01", "readiness", 4);
    const result = await readRecoveryFeed(env, { from: "2026-12-01", to: "2026-12-01" }, NOW);
    expect(result.ok && result.days[0]!.reason).toBe("睡眠明显少于平时");
  });

  it("device sleep wins once its baseline has formed, and when neither baseline has", async () => {
    const { env, d1, metric, history } = setup();
    await setSharing(d1, true, NOW);
    history("sleep_hours_self", "2026-12-01", 8, 20);
    history("sleep_hours_device", "2026-12-01", 6.5, 20);
    metric.run("2026-12-01", "sleep_hours_device", 6.4); // in range for the device
    metric.run("2026-12-01", "sleep_hours_self", 6.3); // would be far below the self baseline
    metric.run("2026-12-01", "readiness", 4);
    metric.run("2026-11-01", "sleep_hours_device", 5.5); // no history at all: device value, short-sleep rule
    metric.run("2026-11-01", "sleep_hours_self", 6.5);
    metric.run("2026-11-01", "readiness", 4);
    const today = await readRecoveryFeed(env, { from: "2026-12-01", to: "2026-12-01" }, NOW);
    expect(today.ok && today.days[0]!.level).toBe("good");
    const early = await readRecoveryFeed(env, { from: "2026-11-01", to: "2026-11-01" }, NOW);
    expect(early.ok && early.days[0]!.reason).toBe("睡眠偏短");
  });

  it("ignores a baseline that is still forming", async () => {
    const { env, d1, metric, history } = setup();
    await setSharing(d1, true, NOW);
    history("sleep_hours_device", "2026-12-01", 8.5, 5);
    metric.run("2026-12-01", "sleep_hours_device", 7);
    metric.run("2026-12-01", "readiness", 4);
    const result = await readRecoveryFeed(env, { from: "2026-12-01", to: "2026-12-01" }, NOW);
    expect(result.ok && result.days[0]!.level).toBe("good");
  });

  it("rejects bad ranges", async () => {
    const { env, d1 } = setup();
    await setSharing(d1, true, NOW);
    for (const request of [{ from: "2026-02-30", to: "2026-03-01" }, { from: "2026-12-02", to: "2026-12-01" }, { from: "2026-10-01", to: "2026-12-01" }, {} as never, null as never]) {
      expect(await readRecoveryFeed(env, request, NOW)).toMatchObject({ ok: false, code: "invalid_request" });
    }
  });

  it("turning sharing off stops reads; the log cannot be edited", async () => {
    const { env, d1, raw } = setup();
    await setSharing(d1, true, NOW);
    expect((await readRecoveryFeed(env, { from: "2026-12-01", to: "2026-12-01" }, NOW)).ok).toBe(true);
    await setSharing(d1, false, NOW);
    expect(await readRecoveryFeed(env, { from: "2026-12-01", to: "2026-12-01" }, NOW)).toMatchObject({ ok: false, code: "not_granted" });
    expect(() => raw.exec("DELETE FROM data_access_log")).toThrow(/append-only/);
    expect(() => raw.exec("UPDATE data_access_log SET result = 'ok'")).toThrow(/append-only/);
  });

  it("the RPC entrypoint goes through the same checks", async () => {
    const { env } = setup();
    const feed = new TimePilotRecoveryFeed({} as never, env);
    expect(await feed.dailyStatus({ from: "2026-12-01", to: "2026-12-01" })).toMatchObject({ ok: false, code: "not_granted" });
  });
});

describe("/privacy sharing switch", () => {
  const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
  const post = (env: Env, on: string, origin?: string, site?: string) => app.fetch(new Request("http://localhost/sharing/time-pilot", {
    method: "POST", body: new URLSearchParams({ on }),
    headers: { "content-type": "application/x-www-form-urlencoded", ...(origin ? { origin } : {}), ...(site ? { "sec-fetch-site": site } : {}) },
  }), env, ctx);

  it("shows off by default, turns on and off, and refuses other origins", async () => {
    const { env, raw } = setup();
    const page = await (await app.fetch(new Request("http://localhost/privacy"), env, ctx)).text();
    expect(page).toContain("已关闭");
    expect((await post(env, "1", "https://evil.example")).status).toBe(403);
    expect(raw.prepare("SELECT COUNT(*) AS n FROM app_grants").get()).toEqual({ n: 0 });
    expect((await post(env, "1", "http://localhost")).status).toBe(303);
    expect(await (await app.fetch(new Request("http://localhost/privacy"), env, ctx)).text()).toContain("已开启");
    expect((await post(env, "0")).status).toBe(403); // neither Origin nor Sec-Fetch-Site
    expect((await post(env, "0", undefined, "cross-site")).status).toBe(403);
    expect((await post(env, "0", undefined, "same-origin")).status).toBe(303);
    // Older browsers send neither header on a same-origin form; a matching Referer is enough then.
    const viaReferer = (referer: string) => app.fetch(new Request("http://localhost/sharing/time-pilot", {
      method: "POST", body: new URLSearchParams({ on: "1" }), headers: { "content-type": "application/x-www-form-urlencoded", referer },
    }), env, ctx);
    expect((await viaReferer("https://evil.example/privacy")).status).toBe(403);
    expect(raw.prepare("SELECT revoked_at IS NOT NULL AS off FROM app_grants").get()).toEqual({ off: 1 });
    expect((await viaReferer("http://localhost/privacy")).status).toBe(303);
    expect(raw.prepare("SELECT revoked_at IS NOT NULL AS off FROM app_grants").get()).toEqual({ off: 0 });
    expect((await post(env, "0", "http://localhost")).status).toBe(303);
    expect(raw.prepare("SELECT revoked_at IS NOT NULL AS off FROM app_grants").get()).toEqual({ off: 1 });
    expect((await post(env, "yes", "http://localhost")).status).toBe(400);
  });
});
