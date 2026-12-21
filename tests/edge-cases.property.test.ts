// Generative (property) tests for the pure logic behind the daily report, EXP-0050.
// fast-check throws hundreds of random inputs at each function and checks invariants: no throw,
// results in range, round trips, missing stays missing (EXP-0007). The clock is always fixed
// (EXP-0013): `today` and `now` are passed in, never read from the machine.
// A failure prints a seed and the shrunk input; turn that input into a plain test in time.test.ts
// or insights.test.ts and fix the code.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { baselineTone, buildReport, clockSpreadMinutes, compareRecent, spearman, TONES, weeklySlope, type Context, type Point } from "../src/lib/insights";
import { coachingLoad, coveredMean, hoursBetweenClock, mad, median, trainingLoad } from "../src/lib/stats";
import { addDays, isIsoDate, localDate, localStamp, parseHaeDate } from "../src/lib/time";

const TZ = "America/Vancouver";
const TODAY = "2026-11-26";
const NOW = new Date("2026-11-26T19:00:00Z");
const RUNS = { numRuns: 300 };

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
// Hundredths, not raw doubles: denormals like 5e-324 turn into ties after arithmetic and only test float rounding.
const finite = fc.integer({ min: -1e8, max: 1e8 }).map((n) => n / 100);
const day = fc.integer({ min: 0, max: 365 * 12 }).map((n) => addDays("2020-01-01", n));
const clock = fc.tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })).map(([h, m]) => `${pad(h)}:${pad(m)}`);
const minutesToClock = (t: number) => `${pad(Math.floor((((t % 1440) + 1440) % 1440) / 60))}:${pad((((t % 1440) + 1440) % 1440) % 60)}`;
/** A daily series ending today: each of the last `days` days has a value or is missing. */
const series = (days: number, min: number, max: number) =>
  fc.array(fc.option(fc.double({ min, max, noNaN: true }), { nil: null }), { minLength: days, maxLength: days })
    .map((vals) => vals.flatMap((v, i) => (v === null ? [] : [{ date: addDays(TODAY, -(days - 1 - i)), value: v }])));

describe("stats", () => {
  it("median lies between min and max and ignores input order", () => {
    fc.assert(fc.property(fc.array(finite, { minLength: 1, maxLength: 60 }), (xs) => {
      const m = median(xs)!;
      expect(m).toBeGreaterThanOrEqual(Math.min(...xs));
      expect(m).toBeLessThanOrEqual(Math.max(...xs));
      expect(median([...xs].reverse())).toBe(m);
      expect(mad(xs)!).toBeGreaterThanOrEqual(0);
    }), RUNS);
    expect(median([])).toBeNull();
    expect(mad([])).toBeNull();
  });

  it("coveredMean never treats missing days as zero", () => {
    fc.assert(fc.property(fc.array(fc.option(fc.double({ min: 0, max: 5000, noNaN: true }), { nil: null }), { maxLength: 40 }),
      fc.double({ min: 0, max: 1, noNaN: true }), (daily, cov) => {
        const present = daily.filter((v): v is number => v !== null);
        const r = coveredMean(daily, cov);
        if (!daily.length || present.length / daily.length < cov) { expect(r).toBeNull(); return; }
        if (!present.length) return; // cov 0 with every day missing: nothing to average
        expect(r!).toBeGreaterThanOrEqual(Math.min(...present) - 1e-9);
        expect(r!).toBeLessThanOrEqual(Math.max(...present) + 1e-9);
      }), RUNS);
  });

  it("load is null when any intensity or RPE is missing, otherwise minutes x effort", () => {
    fc.assert(fc.property(fc.integer({ min: -10, max: 600 }), fc.option(fc.integer({ min: 1, max: 10 }), { nil: null }), (min, int) => {
      const l = coachingLoad(min, int);
      if (min <= 0) expect(l).toBe(0);
      else expect(l).toBe(int === null ? null : min * int);
    }), RUNS);
    fc.assert(fc.property(fc.array(fc.record({ minutes: fc.integer({ min: 0, max: 300 }), rpe: fc.option(fc.integer({ min: 1, max: 10 }), { nil: null }) }), { maxLength: 8 }), (ss) => {
      const l = trainingLoad(ss);
      if (ss.some((s) => s.rpe === null)) expect(l).toBeNull();
      else expect(l).toBe(ss.reduce((a, s) => a + s.minutes * s.rpe!, 0));
    }), RUNS);
  });

  it("hours between bed and wake are in (0, 24] for valid clocks and null otherwise", () => {
    fc.assert(fc.property(clock, clock, (bed, wake) => {
      const h = hoursBetweenClock(bed, wake);
      if (bed === wake) { expect(h).toBeNull(); return; }
      expect(h!).toBeGreaterThan(0);
      expect(h!).toBeLessThan(24);
    }), RUNS);
    fc.assert(fc.property(fc.string({ maxLength: 6 }), clock, (junk, wake) => {
      fc.pre(!/^\d{1,2}:\d{2}$/.test(junk));
      expect(hoursBetweenClock(junk, wake)).toBeNull();
    }), RUNS);
  });
});

describe("time", () => {
  it("addDays round-trips and keeps ISO dates", () => {
    fc.assert(fc.property(day, fc.integer({ min: -800, max: 800 }), (d, n) => {
      const e = addDays(d, n);
      expect(isIsoDate(e)).toBe(true);
      expect(addDays(e, -n)).toBe(d);
      expect(Math.round((Date.parse(e) - Date.parse(d)) / 86_400_000)).toBe(n);
    }), RUNS);
  });

  it("isIsoDate accepts exactly the calendar days that exist", () => {
    fc.assert(fc.property(fc.integer({ min: 1990, max: 2100 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 31 }), (y, m, d) => {
      const real = new Date(Date.UTC(y, m - 1, d)).getUTCDate() === d;
      expect(isIsoDate(`${y}-${pad(m)}-${pad(d)}`)).toBe(real);
    }), RUNS);
  });

  it("parseHaeDate round-trips any valid Health Auto Export timestamp", () => {
    const offset = fc.integer({ min: -12 * 60, max: 14 * 60 }).filter((o) => o % 15 === 0);
    fc.assert(fc.property(fc.integer({ min: 0, max: 365 * 30 }), fc.integer({ min: 0, max: 86_399 }), offset, fc.boolean(), (dn, secs, off, colon) => {
      const date = addDays("2000-01-01", dn);
      const wall = `${pad(Math.floor(secs / 3600))}:${pad(Math.floor(secs / 60) % 60)}:${pad(secs % 60)}`;
      const sign = off < 0 ? "-" : "+";
      const oz = `${pad(Math.floor(Math.abs(off) / 60))}${colon ? ":" : ""}${pad(Math.abs(off) % 60)}`;
      const p = parseHaeDate(`${date} ${wall} ${sign}${oz}`);
      expect(p).not.toBeNull();
      expect(p!.offsetMin).toBe(off);
      // Shift the UTC instant back by the device offset: the wall clock written by the device comes back.
      expect(new Date(Date.parse(p!.utc) + off * 60_000).toISOString().slice(0, 19)).toBe(`${date}T${wall}`);
    }), RUNS);
  });

  it("parseHaeDate rejects out-of-range fields instead of rolling them over", () => {
    const field = fc.constantFrom("hour", "minute", "second", "offsetMinute");
    fc.assert(fc.property(field, fc.integer({ min: 0, max: 99 }), (f, v) => {
      const hh = f === "hour" ? v : 12; const mi = f === "minute" ? v : 30; const ss = f === "second" ? v : 0; const om = f === "offsetMinute" ? v : 0;
      const valid = hh < 24 && mi < 60 && ss < 60 && om < 60;
      const p = parseHaeDate(`2026-06-15 ${pad(hh)}:${pad(mi)}:${pad(ss)} -07${pad(om)}`);
      expect(p !== null).toBe(valid);
    }), RUNS);
  });

  it("localDate is within a day of the UTC date and localStamp never throws", () => {
    fc.assert(fc.property(fc.integer({ min: Date.UTC(2020, 0, 1), max: Date.UTC(2032, 0, 1) }), (ms) => {
      const iso = new Date(ms).toISOString();
      const local = localDate(iso, TZ);
      expect(isIsoDate(local)).toBe(true);
      const diff = (Date.parse(iso.slice(0, 10)) - Date.parse(local)) / 86_400_000;
      expect([0, 1]).toContain(diff); // Vancouver is behind UTC: same day or the day before
      expect(localStamp(iso, TZ, NOW)).toMatch(/^(今天|\d{2}-\d{2}|\d{4}-\d{2}-\d{2}) \d{2}:\d{2}$/);
    }), RUNS);
    fc.assert(fc.property(fc.option(fc.string(), { nil: null }), (junk) => {
      fc.pre(junk === null || Number.isNaN(Date.parse(junk)));
      expect(localStamp(junk, TZ, NOW)).toBe("—");
    }), RUNS);
  });
});

describe("insights", () => {
  it("weeklySlope recovers an exact linear trend whatever the start value", () => {
    fc.assert(fc.property(fc.uniqueArray(fc.integer({ min: 0, max: 27 }), { minLength: 8, maxLength: 28 }),
      fc.double({ min: -2, max: 2, noNaN: true }), fc.double({ min: 40, max: 150, noNaN: true }), (offsets, perWeek, start) => {
        const pts = offsets.sort((a, b) => a - b).map((i) => ({ date: addDays(TODAY, i - 27), value: start + (perWeek / 7) * i }));
        const s = weeklySlope(pts);
        if (pts.at(-1)!.date < addDays(pts[0]!.date, 14)) { expect(s).toBeNull(); return; }
        expect(s!.perWeek).toBeCloseTo(perWeek, 6);
      }), RUNS);
  });

  it("spearman stays in [-1, 1], is symmetric and ignores monotonic rescaling", () => {
    const pts = fc.uniqueArray(fc.integer({ min: 0, max: 59 }), { minLength: 0, maxLength: 60 })
      .chain((idx) => fc.tuple(fc.constant(idx), fc.array(finite, { minLength: idx.length, maxLength: idx.length }), fc.array(finite, { minLength: idx.length, maxLength: idx.length })));
    fc.assert(fc.property(pts, ([idx, va, vb]) => {
      const a: Point[] = idx.map((i, k) => ({ date: addDays(TODAY, -i), value: va[k]! }));
      const b: Point[] = idx.map((i, k) => ({ date: addDays(TODAY, -i), value: vb[k]! }));
      const from = addDays(TODAY, -59);
      const r = spearman(a, b, from);
      if (!r) return;
      expect(Math.abs(r.rho)).toBeLessThanOrEqual(1 + 1e-9);
      expect(spearman(b, a, from)!.rho).toBeCloseTo(r.rho, 9);
      const scaled = a.map((p) => ({ ...p, value: p.value * 3 + 7 })); // strictly increasing transform
      expect(spearman(scaled, b, from)!.rho).toBeCloseTo(r.rho, 9);
    }), RUNS);
  });

  it("wake-time spread does not change when every wake-up shifts by the same amount (also across midnight)", () => {
    // Wake-ups within a 4-hour window, anywhere on the clock: the spread is a property of the gaps, not of the hour.
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 240 }), { minLength: 7, maxLength: 14 }), fc.integer({ min: 0, max: 1439 }), (gaps, shift) => {
      const base = clockSpreadMinutes(gaps.map((g) => minutesToClock(5 * 60 + g)))!; // 05:00–09:00
      const moved = clockSpreadMinutes(gaps.map((g) => minutesToClock(5 * 60 + g + shift)))!;
      expect(moved).toBeCloseTo(base, 6);
      expect(base).toBeLessThanOrEqual(120);
    }), RUNS);
  });

  it("compareRecent reports medians that come from the data", () => {
    fc.assert(fc.property(series(35, 3, 11), (pts) => {
      const c = compareRecent(pts, TODAY);
      if (!c) return;
      const values = pts.map((p) => p.value);
      for (const v of [c.recent, c.baseline]) {
        expect(v).toBeGreaterThanOrEqual(Math.min(...values));
        expect(v).toBeLessThanOrEqual(Math.max(...values));
      }
      expect(c.spread).toBeGreaterThanOrEqual(0);
      expect(c.nRecent).toBeLessThanOrEqual(7);
      expect(c.nBase).toBeLessThanOrEqual(28);
    }), RUNS);
  });

  it("baselineTone: body weight follows the target, other metrics follow their direction", () => {
    fc.assert(fc.property(fc.constantFrom("body_mass", "steps", "resting_heart_rate", "coaching_minutes", "unknown"), finite, fc.option(finite, { nil: null }), (m, delta, toward) => {
      const t = baselineTone(m, delta, toward);
      expect(["good", "watch", "neutral"]).toContain(t);
      if (delta === 0) expect(t).toBe("neutral");
      if (m === "resting_heart_rate" && delta > 0) expect(t).toBe("watch");
    }), RUNS);
  });

  it("buildReport never throws and always gives 1–3 valid focus items", () => {
    const ctx = fc.record({
      goal: fc.constantFrom("sleep", "weight", "performance", "recovery", "general" as const),
      sleep: series(60, 2, 11), sleepSelf: series(60, 2, 11), steps: series(60, 0, 25000), readiness: series(60, 1, 10),
      rhr: series(40, 40, 90), weight: series(30, 50, 120), water: series(3, 0, 4000), coaching: series(60, 0, 480),
      load: fc.array(fc.record({ acute7: fc.option(fc.integer({ min: 0, max: 5000 }), { nil: null }), chronic28: fc.option(fc.integer({ min: 0, max: 5000 }), { nil: null }), coachingMinutes: fc.integer({ min: 0, max: 480 }), coachingLoad: fc.option(fc.integer({ min: 0, max: 4800 }), { nil: null }) }), { maxLength: 3 }),
      redFlag: fc.boolean(), pain: fc.array(fc.record({ area: fc.constantFrom("膝", "肩", "腰"), severity: fc.option(fc.integer({ min: 0, max: 10 }), { nil: null }) }), { maxLength: 3 }),
      waterTargetMl: fc.option(fc.integer({ min: 500, max: 4000 }), { nil: null }), targetWeightKg: fc.option(fc.double({ min: 45, max: 120, noNaN: true }), { nil: null }),
      teachingMinToday: fc.option(fc.integer({ min: 0, max: 600 }), { nil: undefined }), usualBedLocal: fc.option(clock, { nil: null }),
      readinessLoggedToday: fc.option(fc.boolean(), { nil: undefined }), intensityLoggedToday: fc.option(fc.boolean(), { nil: undefined }),
      wake: fc.array(clock, { maxLength: 20 }),
    });
    fc.assert(fc.property(ctx, (g) => {
      const c: Context = {
        today: TODAY, goal: g.goal, redFlags: g.redFlag ? ["胸痛"] : [], pain: g.pain, waterTargetMl: g.waterTargetMl, targetWeightKg: g.targetWeightKg,
        series: { sleep_hours_device: g.sleep, sleep_hours_self: g.sleepSelf, steps: g.steps, readiness: g.readiness, resting_heart_rate: g.rhr, body_mass: g.weight, water: g.water, coaching_minutes: g.coaching },
        load: g.load.map((l, i) => ({ ...l, date: addDays(TODAY, i - g.load.length + 1) })),
        teachingMinToday: g.teachingMinToday, usualBedLocal: g.usualBedLocal, readinessLoggedToday: g.readinessLoggedToday, intensityLoggedToday: g.intensityLoggedToday,
      };
      const r = buildReport(c, g.wake);
      expect(r.focus.length).toBeGreaterThanOrEqual(1);
      expect(r.focus.length).toBeLessThanOrEqual(3);
      for (const f of [...r.focus, ...r.changes, ...r.links, ...r.quality]) {
        expect(TONES).toContain(f.tone);
        expect(f.title).not.toMatch(/NaN|undefined|Infinity/);
        expect(f.detail).not.toMatch(/NaN|undefined|Infinity/);
      }
      if (g.redFlag) expect(r.focus.map((f) => f.key)).toEqual(["red_flag"]);
      else expect(r.focus.some((f) => f.tone === "alert")).toBe(false);
      expect(new Set(r.focus.map((f) => f.key)).size).toBe(r.focus.length);
    }), { numRuns: 200 });
  });
});
