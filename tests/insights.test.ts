import { describe, expect, it } from "vitest";
import { buildReport, clockSpreadMinutes, compareRecent, spearman, weeklySlope, type Point } from "../src/lib/insights";
import { analyses, nextSteps, notNeeded, readinessScore, type Coverage } from "../src/lib/completeness";
import { addDays } from "../src/lib/time";

const today = "2026-11-26";
const daily = (n: number, f: (i: number) => number | null, end = today): Point[] =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(end, -(n - 1 - i)), value: f(i) })).filter((p): p is Point => p.value !== null);

describe("statistics", () => {
  it("needs enough days before comparing", () => {
    expect(compareRecent(daily(10, () => 7), today)).toBeNull();
    const c = compareRecent(daily(35, (i) => (i >= 28 ? 6 : 7.5)), today);
    expect(c?.recent).toBe(6);
    expect(c?.baseline).toBe(7.5);
  });
  it("computes a weekly slope only with spread-out points", () => {
    expect(weeklySlope(daily(7, (i) => 80 - i * 0.1))).toBeNull();
    const s = weeklySlope(daily(28, (i) => 80 - i * 0.1));
    expect(s?.perWeek).toBeCloseTo(-0.7, 5);
  });
  it("spearman is 1 for a monotonic relation and handles ties", () => {
    const a = daily(25, (i) => i); const b = daily(25, (i) => i * i);
    expect(spearman(a, b, "2000-01-01")?.rho).toBeCloseTo(1, 6);
    expect(spearman(daily(25, () => 1), b, "2000-01-01")).toBeNull();
  });
  it("measures wake time spread across midnight", () => {
    expect(clockSpreadMinutes(["23:50", "00:10", "23:50", "00:10", "23:50", "00:10", "00:00"])).toBeLessThan(15);
    expect(clockSpreadMinutes(["07:00", "07:00"])).toBeNull();
  });
});

describe("report", () => {
  const base = { today, goal: "performance" as const, load: [], redFlags: [], pain: [], waterTargetMl: null, targetWeightKg: null };
  it("says nothing confident with little data", () => {
    const r = buildReport({ ...base, series: { steps: daily(5, () => 8000) } });
    expect(r.changes).toHaveLength(0);
    expect(r.links).toHaveLength(0);
  });
  it("flags short sleep against the personal baseline", () => {
    const sleep = daily(35, (i) => (i === 34 ? 5.5 : 7.5));
    const r = buildReport({ ...base, series: { sleep_hours_device: sleep } });
    expect(r.focus[0]?.key).toBe("short_sleep");
  });
  it("red flags replace all other advice", () => {
    const r = buildReport({ ...base, redFlags: ["chest_pain"], series: { sleep_hours_device: daily(35, () => 5) } });
    expect(r.focus).toHaveLength(1);
    expect(r.focus[0]?.tone).toBe("alert");
  });
  it("labels correlation, never causation, and needs 21 paired days", () => {
    const few = buildReport({ ...base, series: { sleep_hours_self: daily(15, (i) => 6 + (i % 3)), readiness: daily(15, (i) => 2 + (i % 3)) } });
    expect(few.links).toHaveLength(0);
    const many = buildReport({ ...base, series: { sleep_hours_self: daily(30, (i) => 6 + (i % 3)), readiness: daily(30, (i) => 2 + (i % 3)) } });
    expect(many.links[0]?.detail).toContain("不代表");
  });
  it("catches an implausible weight jump", () => {
    const r = buildReport({ ...base, series: { body_mass: [{ date: addDays(today, -1), value: 77 }, { date: today, value: 80.5 }] } });
    expect(r.quality.some((q) => q.key.startsWith("weight_jump"))).toBe(true);
  });
  it("never shows more than three focus items", () => {
    const r = buildReport({ ...base, goal: "weight", waterTargetMl: 2500, pain: [{ area: "膝", severity: 6 }],
      load: [{ date: today, acute7: 400, chronic28: 200, coachingMinutes: 0, coachingLoad: 0 }],
      series: { sleep_hours_device: daily(35, (i) => (i === 34 ? 5 : 7.5)), water: [{ date: addDays(today, -1), value: 500 }] } });
    expect(r.focus.length).toBe(3);
  });
});

describe("daily actions", () => {
  const base = { today, goal: "performance" as const, load: [], redFlags: [], pain: [], waterTargetMl: null, targetWeightKg: null };
  const observational = /近 7 天|平常水平|高于|低于/;
  it("there is always at least one thing to do, even with no data", () => {
    const r = buildReport({ ...base, series: {}, readinessLoggedToday: false });
    expect(r.focus.map((f) => f.key)).toEqual(["log_readiness"]);
    const ok = buildReport({ ...base, series: {}, readinessLoggedToday: true, usualBedLocal: "23:00" });
    expect(ok.focus[0]?.title).toBe("今晚 23:00 按时上床");
  });
  it("focus titles say what to do; the observation and numbers move to the reason", () => {
    const r = buildReport({ ...base, usualBedLocal: "00:15", series: {
      sleep_hours_self: daily(35, (i) => (i >= 28 ? 6.2 : 7.4)), steps: daily(35, (i) => (i >= 28 ? 6000 : 10000)), readiness: daily(35, (i) => (i >= 28 ? 2 : 4)) } });
    expect(r.focus.length).toBe(3);
    for (const f of r.focus) { expect(f.title).not.toMatch(observational); expect(f.detail.length).toBeGreaterThan(5); }
    expect(r.focus.find((f) => f.key === "short_sleep")?.detail).toContain("23:45"); // 30 min before 00:15, across midnight
    expect(r.focus.find((f) => f.key === "trend_steps")?.detail).toContain("10,000");
  });
  it("short sleep advice uses today's teaching minutes when Coachchalk has them", () => {
    const sleep = daily(35, (i) => (i === 34 ? 5.4 : 7.5));
    expect(buildReport({ ...base, teachingMinToday: 180, series: { sleep_hours_device: sleep } }).focus[0]?.title).toContain("今天的 180 分钟课");
    expect(buildReport({ ...base, teachingMinToday: null, series: { sleep_hours_device: sleep } }).focus[0]?.title).toContain("今天有课的话");
  });
  it("without enough history the fallback does not claim you are in your usual range", () => {
    const r = buildReport({ ...base, series: {}, readinessLoggedToday: true });
    expect(r.focus[0]?.key).toBe("keep_rhythm");
    expect(r.focus[0]?.detail).toContain("数据还不够");
    expect(r.focus[0]?.tone).toBe("neutral");
  });
  it("no 'keep going' advice next to a caution", () => {
    const r = buildReport({ ...base, series: {
      sleep_hours_device: daily(35, (i) => (i === 34 ? 5.2 : 7.5)), steps: daily(35, (i) => (i >= 28 ? 12000 : 8000)) } });
    expect(r.focus.some((f) => f.key === "short_sleep")).toBe(true);
    expect(r.focus.every((f) => f.tone !== "good")).toBe(true);
  });
  it("the intensity reminder only uses today's teaching, not an older day", () => {
    const y = addDays(today, -1);
    const old = buildReport({ ...base, series: {}, readinessLoggedToday: true, load: [{ date: y, acute7: null, chronic28: null, coachingMinutes: 90, coachingLoad: null }] });
    expect(old.focus.some((f) => f.key === "log_intensity")).toBe(false);
    const now = buildReport({ ...base, series: {}, readinessLoggedToday: true, load: [{ date: today, acute7: null, chronic28: null, coachingMinutes: 90, coachingLoad: null }] });
    expect(now.focus[0]?.key).toBe("log_intensity");
  });
  it("says 'all in your usual range' only when 2+ metrics were compared and none moved", () => {
    const flat = { sleep_hours_device: daily(35, () => 7.5), steps: daily(35, () => 9000) };
    expect(buildReport({ ...base, series: flat, readinessLoggedToday: true }).focus[0]?.detail).toContain("各项指标都在你的平常范围内");
    const one = buildReport({ ...base, series: { coaching_minutes: daily(35, (i) => (i >= 28 ? 240 : 120)) }, readinessLoggedToday: true });
    expect(one.focus[0]?.detail).not.toContain("各项指标都在");
    expect(one.focus[0]?.tone).toBe("neutral");
    const single = buildReport({ ...base, series: { sleep_hours_device: daily(35, () => 7.5) }, readinessLoggedToday: true });
    expect(single.focus[0]?.detail).toContain("只有 1 项");
    const better = buildReport({ ...base, series: { sleep_hours_device: daily(35, (i) => (i >= 28 ? 8.6 : 7.2)), steps: daily(35, () => 9000) }, readinessLoggedToday: true });
    expect(better.focus.map((f) => f.detail).join()).not.toContain("各项指标都在");
  });
  it("the intensity reminder follows today's Coachchalk minutes, and stops once intensity is tapped", () => {
    const r = buildReport({ ...base, series: {}, readinessLoggedToday: true, teachingMinToday: 120, load: [] });
    expect(r.focus[0]?.key).toBe("log_intensity");
    expect(r.focus[0]?.detail).toContain("120");
    const done = buildReport({ ...base, series: {}, readinessLoggedToday: true, teachingMinToday: 120, intensityLoggedToday: true, load: [] });
    expect(done.focus.some((f) => f.key === "log_intensity")).toBe(false);
  });
  it("an unaddressed watch trend also blocks 'keep going' advice", () => {
    const r = buildReport({ ...base, goal: "weight", targetWeightKg: 68, series: {
      body_mass: daily(28, (i) => (i < 20 ? 70 + i * 0.05 : null)), readiness: daily(35, (i) => (i >= 28 ? 4.5 : 3)) } });
    expect(r.focus.some((f) => f.key === "weigh_in")).toBe(true);
    expect(r.focus.every((f) => f.tone !== "good")).toBe(true);
  });
  it("weight advice follows the direction of the target", () => {
    const rising = daily(28, (i) => 70 + i * 0.05); // moving away from a lower target
    const down = buildReport({ ...base, goal: "weight", targetWeightKg: 68, series: { body_mass: rising } });
    expect(down.focus.find((f) => f.key === "weight_slope")?.title).toContain("主食");
    const falling = daily(28, (i) => 70 - i * 0.05); // moving away from a higher target
    const up = buildReport({ ...base, goal: "weight", targetWeightKg: 74, series: { body_mass: falling } });
    expect(up.focus.find((f) => f.key === "weight_slope")?.title).toContain("蛋白质");
  });
});

describe("completeness", () => {
  const empty: Coverage = { days: 28, weighIns: 0, weighInSpanDays: 0, sleepNights: 0, deviceSleepNights: 0, wakeTimes: 0, stepsDays: 0,
    teachingDays: 0, teachingDaysWithIntensity: 0, workouts: 0, workoutsWithRpe: 0, subjectiveDays: 0, hrvDays: 0, restingHrDays: 0,
    mealDays: 0, dietaryEnergyDays: 0, waterDays: 0, pairedSleepReadiness: 0,
    profileFields: { heightCm: false, birthYear: false, goal: false, usualSchedule: false }, coachchalkConnected: false };
  it("weights analyses by goal", () => {
    const sleep = analyses(empty, "sleep"); const weight = analyses(empty, "weight");
    expect(sleep[0]?.key).toMatch(/sleep/);
    expect(weight[0]?.key).toMatch(/weight_trend|nutrition/);
    expect(notNeeded(sleep).map((a) => a.key)).toContain("weight_trend");
  });
  it("irrelevant data does not lower the score", () => {
    const good = { ...empty, sleepNights: 20, wakeTimes: 14, subjectiveDays: 20, pairedSleepReadiness: 21, stepsDays: 25, coachchalkConnected: true, teachingDays: 10, teachingDaysWithIntensity: 9, hrvDays: 14 };
    expect(readinessScore(analyses(good, "sleep"))).toBe(100);
    expect(readinessScore(analyses(good, "weight"))).toBeLessThan(60);
  });
  it("suggests at most two next steps, cheapest first", () => {
    const steps = nextSteps(analyses(empty, "performance"));
    expect(steps.length).toBe(2);
    expect(steps.every((s) => s.next)).toBe(true);
  });
});
