// Recovery summary for Time Pilot: one word per day (good / watch / insufficient) and one
// qualitative reason. No numbers, metric values or baselines ever leave this file's result:
// Time Pilot only needs to know whether to plan a lighter day.
//
// Off by default. The user turns sharing on in /privacy (app_grants), and every read, allowed or
// refused, is a row in data_access_log.
import { baseline } from "./stats";
import { addDays, localDate } from "./time";

export const RECOVERY_FEED_SCHEMA_VERSION = 1;
export const RECOVERY_APP = "time-pilot";
/** Longest range one read may ask for. */
export const MAX_RANGE_DAYS = 31;

export type RecoveryLevel = "good" | "watch" | "insufficient";
export type RecoveryDay = { date: string; level: RecoveryLevel; reason: string };
export type RecoveryFeedResult =
  | { ok: true; schemaVersion: number; from: string; to: string; timeZone: string; generatedAt: string; days: RecoveryDay[] }
  | { ok: false; code: "not_granted" | "invalid_request" | "unavailable"; error: string };
export type RecoveryRequest = { from: string; to: string; purpose?: string };

/** What one day's signals look like after comparison with the personal baseline. */
export interface DaySignals {
  sleepHours: number | null;
  sleepMedian: number | null; // 28-day median, only when the baseline is ready
  readiness: number | null; // 1..5, self-reported
  restingHr: number | null;
  restingHrBase: { median: number; mad: number } | null;
  hrv: number | null;
  hrvBase: { median: number; mad: number } | null;
  loadRatio: number | null; // acute 7-day / chronic 28-day
}

const MAD_SCALE = 1.4826;

/**
 * The level for one day. Each available signal either looks normal or raises a flag; fewer than
 * two available signals means there is not enough to say anything (missing is missing, EXP-0007).
 * The reason names the first flag in this order, never a number.
 */
export function classifyDay(s: DaySignals): { level: RecoveryLevel; reason: string } {
  const flags: string[] = [];
  let available = 0;
  if (s.sleepHours !== null) {
    available += 1;
    if (s.sleepMedian !== null && s.sleepHours < s.sleepMedian - 1) flags.push("睡眠明显少于平时");
    else if (s.sleepHours < 6) flags.push("睡眠偏短");
  }
  if (s.readiness !== null) {
    available += 1;
    if (s.readiness <= 2) flags.push("自评恢复较差");
  }
  if (s.restingHr !== null && s.restingHrBase) {
    available += 1;
    if (s.restingHr > s.restingHrBase.median + Math.max(5, 2 * MAD_SCALE * s.restingHrBase.mad)) flags.push("静息心率高于平时");
  }
  if (s.hrv !== null && s.hrvBase) {
    available += 1;
    if (s.hrv < s.hrvBase.median - Math.max(8, 2 * MAD_SCALE * s.hrvBase.mad)) flags.push("HRV 低于平时");
  }
  if (s.loadRatio !== null) {
    available += 1;
    if (s.loadRatio > 1.3) flags.push("最近一周负荷明显高于平时");
  }
  if (flags.length) return { level: "watch", reason: flags[0]! };
  if (available < 2) return { level: "insufficient", reason: "这天的记录太少，无法判断" };
  return { level: "good", reason: "睡眠和身体指标都在平时范围内" };
}

/** A real calendar date in YYYY-MM-DD (rejects 2026-02-30). */
function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function spanDays(from: string, to: string) {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) + 1;
}

type Row = { local_date: string; metric: string; value: number };

/** Days of history a day is compared with (the 28 days before it, as in jobs/derived.ts). */
const BASELINE_DAYS = 28;

/**
 * Levels for the days in [from, to] that are not in the future. Days after today are left out:
 * nothing is known about them yet. Today's level can change as the day's data arrives.
 */
export async function recoveryDays(db: D1Database, from: string, to: string, today: string): Promise<RecoveryDay[]> {
  const last = to < today ? to : today;
  if (last < from) return [];
  const metrics = ["sleep_hours_device", "sleep_hours_self", "readiness", "resting_heart_rate", "hrv_sdnn"];
  const [values, loads] = await Promise.all([
    // The range plus the 28 days before it, so each day gets a baseline of its own.
    db.prepare(`SELECT local_date, metric, value FROM daily_metrics WHERE local_date >= ? AND local_date <= ? AND metric IN (${metrics.map(() => "?").join(",")})`)
      .bind(addDays(from, -BASELINE_DAYS), last, ...metrics).all<Row>(),
    db.prepare("SELECT local_date, acute_7, chronic_28 FROM daily_load WHERE local_date >= ? AND local_date <= ?")
      .bind(from, last).all<{ local_date: string; acute_7: number | null; chronic_28: number | null }>(),
  ]);
  const value = new Map((values.results ?? []).map((r) => [`${r.local_date}|${r.metric}`, r.value]));
  const load = new Map((loads.results ?? []).map((r) => [r.local_date, r]));
  /** Median and MAD of the 28 days before `date` (the day itself excluded); null until 14 days exist. */
  const baseFor = (metric: string, date: string) => {
    const window: number[] = [];
    for (let d = addDays(date, -BASELINE_DAYS); d < date; d = addDays(d, 1)) {
      const v = value.get(`${d}|${metric}`);
      if (v !== undefined) window.push(v);
    }
    const b = baseline(window);
    return b.ready && b.median !== null && b.mad !== null ? { median: b.median, mad: b.mad } : null;
  };

  const days: RecoveryDay[] = [];
  for (let date = from; date <= last; date = addDays(date, 1)) {
    // Device sleep wins over self-reported sleep, except while the device baseline is still forming
    // and the self-reported one has formed: a value is always compared with a baseline of the same
    // kind, never mixed.
    const device = value.get(`${date}|sleep_hours_device`) ?? null;
    const self = value.get(`${date}|sleep_hours_self`) ?? null;
    const deviceBase = device === null ? null : baseFor("sleep_hours_device", date);
    const selfBase = self === null ? null : baseFor("sleep_hours_self", date);
    // Self-reported sleep is used only when it can be compared and the device value cannot.
    const useDevice = device !== null && (deviceBase !== null || selfBase === null);
    const sleepHours = useDevice ? device : self;
    const sleepMedian = useDevice ? deviceBase?.median ?? null : selfBase?.median ?? null;
    const l = load.get(date);
    const { level, reason } = classifyDay({
      sleepHours,
      sleepMedian,
      readiness: value.get(`${date}|readiness`) ?? null,
      restingHr: value.get(`${date}|resting_heart_rate`) ?? null,
      restingHrBase: baseFor("resting_heart_rate", date),
      hrv: value.get(`${date}|hrv_sdnn`) ?? null,
      hrvBase: baseFor("hrv_sdnn", date),
      loadRatio: l?.acute_7 != null && l.chronic_28 ? l.acute_7 / l.chronic_28 : null,
    });
    days.push({ date, level, reason });
  }
  return days;
}

export async function sharingOn(db: D1Database, app = RECOVERY_APP) {
  const row = await db.prepare("SELECT revoked_at FROM app_grants WHERE app = ?").bind(app).first<{ revoked_at: string | null }>();
  return Boolean(row && row.revoked_at === null);
}

export async function setSharing(db: D1Database, on: boolean, now = new Date(), app = RECOVERY_APP) {
  const stamp = now.toISOString();
  if (on) {
    await db.prepare(`INSERT INTO app_grants (app, granted_at, revoked_at) VALUES (?, ?, NULL)
      ON CONFLICT(app) DO UPDATE SET granted_at = CASE WHEN app_grants.revoked_at IS NULL THEN app_grants.granted_at ELSE excluded.granted_at END, revoked_at = NULL`)
      .bind(app, stamp).run();
  } else {
    await db.prepare("UPDATE app_grants SET revoked_at = ? WHERE app = ? AND revoked_at IS NULL").bind(stamp, app).run();
  }
}

async function log(db: D1Database, entry: { at: string; purpose?: unknown; from?: unknown; to?: unknown; result: string; days?: number }) {
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : null);
  await db.prepare("INSERT INTO data_access_log (id, app, at, purpose, range_from, range_to, result, days) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), RECOVERY_APP, entry.at, text(entry.purpose, 200), text(entry.from, 10), text(entry.to, 10), entry.result, entry.days ?? 0).run();
}

/** The whole read: check the grant and the request, compute, log. Never throws. */
export async function readRecoveryFeed(env: { DB: D1Database; LOCAL_TIME_ZONE: string }, request: RecoveryRequest, now = new Date()): Promise<RecoveryFeedResult> {
  const db = env.DB;
  const at = now.toISOString();
  const req = (request && typeof request === "object" ? request : {}) as Partial<RecoveryRequest>;
  try {
    if (!(await sharingOn(db))) {
      await log(db, { at, purpose: req.purpose, from: req.from, to: req.to, result: "not_granted" });
      return { ok: false, code: "not_granted", error: "Coach Health 里没有打开「允许 Time Pilot 读取恢复摘要」" };
    }
    const { from, to } = req;
    if (!isDate(from) || !isDate(to) || from > to || spanDays(from, to) > MAX_RANGE_DAYS) {
      await log(db, { at, purpose: req.purpose, from, to, result: "invalid_request" });
      return { ok: false, code: "invalid_request", error: `from/to 需为 YYYY-MM-DD，from ≤ to，最多 ${MAX_RANGE_DAYS} 天` };
    }
    const days = await recoveryDays(db, from, to, localDate(now, env.LOCAL_TIME_ZONE));
    await log(db, { at, purpose: req.purpose, from, to, result: "ok", days: days.length });
    return { ok: true, schemaVersion: RECOVERY_FEED_SCHEMA_VERSION, from, to, timeZone: env.LOCAL_TIME_ZONE, generatedAt: at, days };
  } catch (error) {
    console.warn("[recovery-feed] failed:", error instanceof Error ? error.name : "unknown_error");
    try { await log(db, { at, purpose: req.purpose, from: req.from, to: req.to, result: "error" }); } catch { /* the read already failed */ }
    return { ok: false, code: "unavailable", error: "Coach Health 暂时无法计算恢复摘要" };
  }
}

/** For /privacy: whether sharing is on and the latest reads. */
export async function sharingState(db: D1Database) {
  const grant = await db.prepare("SELECT granted_at, revoked_at FROM app_grants WHERE app = ?").bind(RECOVERY_APP)
    .first<{ granted_at: string; revoked_at: string | null }>();
  const reads = await db.prepare("SELECT at, purpose, range_from, range_to, result, days FROM data_access_log WHERE app = ? ORDER BY at DESC LIMIT 10")
    .bind(RECOVERY_APP).all<{ at: string; purpose: string | null; range_from: string | null; range_to: string | null; result: string; days: number }>();
  return { on: Boolean(grant && grant.revoked_at === null), grantedAt: grant?.revoked_at === null ? grant.granted_at : null, reads: reads.results ?? [] };
}
