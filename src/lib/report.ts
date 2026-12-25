// Staged reports: 短期 (7 days), 中期 (4 weeks), 长期 (12 months). The first stage works from day one, so a new
// watch owner learns something in the first week instead of waiting for a 14-day personal baseline.
// Two-step judging, never mixed silently:
//   - baseline not ready -> public reference ranges and "this week vs last week", labelled 初步
//   - 14+ earlier days   -> your own usual level
// Pure functions over daily values; missing days stay missing and no number here comes from a model.
import { addDays } from "./time";
import { median, BASELINE_MIN_DAYS } from "./stats";
import { sleepSeries, type Point, type Series, type Tone } from "./insights";

export const STAGES = ["short", "mid", "long"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, { name: string; span: string }> = {
  short: { name: "短期", span: "近 7 天" }, mid: { name: "中期", span: "近 4 周" }, long: { name: "长期", span: "近 1 年" },
};

export type ReportMetric = "sleep" | "resting_heart_rate" | "hrv_sdnn" | "exercise_minutes" | "steps" | "teaching" | "readiness" | "body_mass";

interface Spec {
  label: string; unit: string; digits: number;
  higherIs: "good" | "bad" | "neutral";
  /** Smallest change worth mentioning. */
  minDelta: number;
  /** Added up over the day, so today's value is still growing and is left out. */
  additive: boolean;
}

export const REPORT_METRICS: Record<ReportMetric, Spec> = {
  sleep: { label: "睡眠", unit: "小时/晚", digits: 1, higherIs: "good", minDelta: 0.4, additive: false },
  resting_heart_rate: { label: "静息心率", unit: "bpm", digits: 0, higherIs: "bad", minDelta: 3, additive: false },
  hrv_sdnn: { label: "HRV", unit: "ms", digits: 0, higherIs: "good", minDelta: 6, additive: false },
  exercise_minutes: { label: "锻炼时间", unit: "分钟/天", digits: 0, higherIs: "neutral", minDelta: 15, additive: true },
  steps: { label: "步数", unit: "步/天", digits: 0, higherIs: "neutral", minDelta: 1500, additive: true },
  teaching: { label: "教学", unit: "小时/周", digits: 1, higherIs: "neutral", minDelta: 3, additive: true },
  readiness: { label: "主观恢复", unit: "/5", digits: 1, higherIs: "good", minDelta: 0.5, additive: false },
  body_mass: { label: "体重", unit: "kg", digits: 1, higherIs: "neutral", minDelta: 0.8, additive: false },
};
const ORDER = Object.keys(REPORT_METRICS) as ReportMetric[];

/** Adults: 7+ hours a night (AASM/SRS consensus, 2015). */
export const SLEEP_REFERENCE_H = 7;
/** Adults: 60–100 bpm at rest; trained people are often lower (Mayo Clinic). */
export const RESTING_HR_HIGH = 100;

/** Days with data a bucket needs before it counts (a week, a month). Teaching is a weekly rate, so it needs whole weeks. */
const MIN_DAYS: Record<Stage, number> = { short: 3, mid: 3, long: 8 };
const MIN_TEACHING_DAYS: Record<Stage, number> = { short: 7, mid: 7, long: 14 };

export interface Bucket { from: string; to: string; label: string; n: number; value: number | null }

export interface MetricReport {
  metric: ReportMetric;
  label: string; unit: string; digits: number;
  /** Mean over the stage (teaching: hours per week). Null when there is no day with data. */
  value: number | null;
  n: number;
  /** Enough data for this stage to say something. */
  ready: boolean;
  tone: Tone;
  /** What it means, in one line. */
  reading: string;
  /** What is still needed; null when ready. */
  unlock: string | null;
  /** Latest value ever seen, for metrics with nothing in this stage. */
  last: Point | null;
  buckets: Bucket[];
  /** Later part minus earlier part (mid, long) or this week minus the comparison (short). */
  delta: number | null;
  /** Judged against public ranges because the personal baseline is not ready. */
  preliminary: boolean;
}

export interface StageFinding { metric: ReportMetric; tone: Tone; title: string; detail: string }

export interface StageReport {
  stage: Stage;
  headline: string;
  findings: StageFinding[]; // at most 3
  action: { title: string; detail: string } | null;
  metrics: MetricReport[];
  readyCount: number;
}

export interface ReportInput {
  today: string;
  series: Series;
  /** First day Coachchalk reported any work; days before it are unknown, not zero. */
  workSince: string | null;
  /** Last day the Coachchalk sync covers (normally yesterday or today). */
  workUntil: string | null;
  usualBedLocal?: string | null;
  targetWeightKg?: number | null;
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const within = (p: Point[], from: string, to: string) => p.filter((x) => x.date >= from && x.date <= to);
export function fmtNum(v: number, digits: number) {
  return v.toLocaleString("zh-CN", { maximumFractionDigits: digits });
}
function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}
const later = (a: string, b: string) => (a > b ? a : b);
const earlierOf = (a: string, b: string) => (a < b ? a : b);

function pointsFor(metric: ReportMetric, s: Series): Point[] {
  if (metric === "sleep") return sleepSeries(s);
  if (metric === "teaching") return s.coaching_minutes ?? [];
  return s[metric] ?? [];
}

/** Mean of a period; teaching becomes hours per week over the days Coachchalk covers (no lesson = 0 that day). */
function summarise(metric: ReportMetric, points: Point[], from: string, to: string, input: ReportInput): { value: number | null; n: number } {
  if (metric === "teaching") {
    if (!input.workSince || !input.workUntil) return { value: null, n: 0 };
    const a = later(from, input.workSince); const b = earlierOf(to, input.workUntil);
    const covered = a > b ? 0 : daysBetween(a, b) + 1;
    if (!covered) return { value: null, n: 0 };
    return { value: (within(points, a, b).reduce((t, p) => t + p.value, 0) / 60 / covered) * 7, n: covered };
  }
  const v = within(points, from, to).map((p) => p.value);
  return { value: v.length ? mean(v) : null, n: v.length };
}

/** Last day a stage may use: additive metrics stop at yesterday because today is not over. */
const lastDay = (metric: ReportMetric, today: string) => (REPORT_METRICS[metric].additive ? addDays(today, -1) : today);

/** Four rolling weeks, or twelve calendar months ending this month. Oldest first. */
function bucketRanges(stage: "mid" | "long", end: string): { from: string; to: string; label: string }[] {
  if (stage === "mid") {
    return [3, 2, 1, 0].map((i) => {
      const from = addDays(end, -(i * 7 + 6));
      return { from, to: addDays(end, -i * 7), label: `${Number(from.slice(5, 7))}/${Number(from.slice(8))}` };
    });
  }
  const y = Number(end.slice(0, 4)); const m = Number(end.slice(5, 7)) - 1;
  return Array.from({ length: 12 }, (_, i) => {
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const first = new Date(Date.UTC(y, m - 11 + i, 1, 12)); const last = new Date(Date.UTC(y, m - 10 + i, 0, 12));
    return { from: iso(first), to: earlierOf(iso(last), end), label: `${first.getUTCMonth() + 1}月` };
  });
}

/** First day the long report looks at; callers load their series from here. */
export function reportFrom(today: string): string {
  // Yesterday can still be last month, one month further back than today's.
  return earlierOf(bucketRanges("long", today)[0]!.from, bucketRanges("long", addDays(today, -1))[0]!.from);
}

function toneFor(metric: ReportMetric, delta: number, input: ReportInput, from: number): Tone {
  if (metric === "body_mass") {
    const t = input.targetWeightKg;
    return t == null || t === from ? "neutral" : Math.sign(delta) === Math.sign(t - from) ? "good" : "watch";
  }
  const h = REPORT_METRICS[metric].higherIs;
  if (metric === "teaching") return delta > 0 && delta >= from * 0.25 ? "watch" : "neutral";
  return h === "neutral" ? "neutral" : (delta > 0) === (h === "good") ? "good" : "watch";
}

/** Reading against a public range. Null when none exists (HRV, steps, weight): then we say so. */
function reference(metric: ReportMetric, value: number): { tone: Tone; text: string } | null {
  if (metric === "sleep") {
    return value < SLEEP_REFERENCE_H ? { tone: "watch", text: `低于成人建议的每晚 ${SLEEP_REFERENCE_H} 小时` } : { tone: "good", text: `达到成人建议的每晚 ${SLEEP_REFERENCE_H} 小时` };
  }
  if (metric === "resting_heart_rate") {
    if (value > RESTING_HR_HIGH) return { tone: "watch", text: "高于成人常见范围 60–100，持续这样建议问医生" };
    return { tone: "neutral", text: value < 60 ? "低于 60，经常运动的人很常见；如果头晕或乏力请问医生" : "在成人常见范围 60–100 内" };
  }
  if (metric === "readiness") return value < 2.5 ? { tone: "watch", text: "你自己觉得恢复偏差" } : { tone: "neutral", text: "你自己的感受评分" };
  return null;
}

const NO_REFERENCE: Partial<Record<ReportMetric, string>> = {
  hrv_sdnn: "HRV 没有通用标准，只和你自己比", exercise_minutes: "包含上课时手表算作锻炼的时间", steps: "包含上课走动", teaching: "来自 Coachchalk 已完成的课",
};

function base(metric: ReportMetric, points: Point[]): Pick<MetricReport, "metric" | "label" | "unit" | "digits" | "last"> {
  const s = REPORT_METRICS[metric];
  return { metric, label: s.label, unit: s.unit, digits: s.digits, last: points.at(-1) ?? null };
}

function shortMetric(metric: ReportMetric, input: ReportInput): MetricReport {
  const spec = REPORT_METRICS[metric]; const points = pointsFor(metric, input.series);
  const end = lastDay(metric, input.today); const from = addDays(end, -6);
  const { value, n } = summarise(metric, points, from, end, input);
  const need = metric === "teaching" ? MIN_TEACHING_DAYS.short : MIN_DAYS.short;
  const daily = new Map(within(points, from, end).map((p) => [p.date, p.value]));
  const buckets = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(from, i); const raw = daily.get(d);
    const known = metric === "teaching" && input.workSince && input.workUntil && d >= input.workSince && d <= input.workUntil;
    const v = raw ?? (known ? 0 : undefined);
    return { from: d, to: d, label: `${Number(d.slice(8))}日`, n: v === undefined ? 0 : 1, value: v === undefined ? null : metric === "teaching" ? v / 60 : v };
  });
  const out: MetricReport = { ...base(metric, points), value, n, ready: value !== null && n >= need, tone: "neutral", reading: "", unlock: null, buckets, delta: null, preliminary: false };
  if (value === null) { out.unlock = `有 ${need} 天数据就能看`; return out; }
  if (!out.ready) { out.reading = `目前 ${n} 天`; out.unlock = `再有 ${need - n} 天就能给出小结`; return out; }

  const ref = reference(metric, value);
  // Personal baseline: the 28 days before this week, at least 14 of them with data.
  const earlier = within(points, addDays(from, -28), addDays(from, -1)).map((p) => p.value);
  const prev = summarise(metric, points, addDays(from, -7), addDays(from, -1), input);
  let against: { value: number; words: string; spread: number } | null = null;
  if (metric === "teaching") {
    const b = summarise(metric, points, addDays(from, -28), addDays(from, -1), input);
    if (b.value !== null && b.n >= BASELINE_MIN_DAYS) against = { value: b.value, words: "前 4 周平均", spread: 0 };
  } else if (earlier.length >= BASELINE_MIN_DAYS) {
    const m = median(earlier)!;
    against = { value: m, words: "平常", spread: median(earlier.map((v) => Math.abs(v - m)))! * 1.4826 };
  }
  if (!against) {
    out.preliminary = true;
    if (prev.value !== null && prev.n >= need) against = { value: prev.value, words: "前 7 天", spread: 0 };
  }
  if (against) {
    out.delta = value - against.value;
    const moved = Math.abs(out.delta) >= Math.max(spec.minDelta, against.spread);
    out.reading = moved ? `比${against.words}（${fmtNum(against.value, spec.digits)}）${out.delta > 0 ? "高" : "低"} ${fmtNum(Math.abs(out.delta), spec.digits)}` : `和${against.words}（${fmtNum(against.value, spec.digits)}）差不多`;
    if (moved) out.tone = toneFor(metric, out.delta, input, against.value);
  }
  if (ref) {
    out.reading = out.reading ? `${out.reading}；${ref.text}` : ref.text;
    // Sleeping 6 hours "as usual" is still short, so a reference warning wins over "same as usual" or "better".
    if (ref.tone === "watch" || out.tone === "neutral") out.tone = ref.tone;
  } else if (!out.reading) out.reading = NO_REFERENCE[metric] ?? "先看数字，再多几天就能比较";
  return out;
}

function trendMetric(stage: "mid" | "long", metric: ReportMetric, input: ReportInput): MetricReport {
  const spec = REPORT_METRICS[metric]; const points = pointsFor(metric, input.series);
  const end = lastDay(metric, input.today);
  const need = metric === "teaching" ? MIN_TEACHING_DAYS[stage] : MIN_DAYS[stage];
  const buckets: Bucket[] = bucketRanges(stage, end).map((r) => {
    const s = summarise(metric, points, r.from, r.to, input);
    return { ...r, n: s.n, value: s.n >= need ? s.value : null };
  });
  const whole = summarise(metric, points, buckets[0]!.from, end, input);
  const valid = buckets.filter((b) => b.value !== null);
  const unit = stage === "mid" ? "周" : "个月";
  const out: MetricReport = { ...base(metric, points), value: whole.value, n: whole.n, ready: valid.length >= 2, tone: "neutral", reading: "", unlock: null, buckets, delta: null, preliminary: false };
  if (!out.ready) {
    const more = 2 - valid.length;
    out.reading = whole.n ? `目前 ${whole.n} 天` : "";
    out.unlock = `再有 ${more} ${unit}（${metric === "teaching" && stage === "mid" ? "整周" : `每${stage === "mid" ? "周" : "月"}至少 ${need} 天`}）就能看变化`;
    return out;
  }
  const cut = valid.length - Math.floor(valid.length / 2);
  const before = mean(valid.slice(0, cut).map((b) => b.value!)); const after = mean(valid.slice(cut).map((b) => b.value!));
  out.delta = after - before;
  const moved = Math.abs(out.delta) >= spec.minDelta;
  const lead = stage === "mid" ? `后 ${valid.length - cut} 周` : `最近 ${valid.length - cut} 个月`;
  out.reading = moved ? `从 ${fmtNum(before, spec.digits)} ${out.delta > 0 ? "升" : "降"}到 ${fmtNum(after, spec.digits)}（${lead}对比之前）` : `基本稳定，在 ${fmtNum(Math.min(before, after), spec.digits)}–${fmtNum(Math.max(before, after), spec.digits)} 之间`;
  if (fmtNum(before, spec.digits) === fmtNum(after, spec.digits)) out.reading = `基本稳定，约 ${fmtNum(after, spec.digits)}`;
  if (moved) out.tone = toneFor(metric, out.delta, input, before);
  if (metric === "sleep" && after < SLEEP_REFERENCE_H) { out.tone = "watch"; out.reading += `；低于建议的 ${SLEEP_REFERENCE_H} 小时`; }
  return out;
}

function titleFor(stage: Stage, m: MetricReport): string {
  const now = m.value === null ? "" : fmtNum(m.value, m.digits);
  const moved = m.delta !== null && Math.abs(m.delta) >= REPORT_METRICS[m.metric].minDelta;
  if (m.metric === "sleep" && m.tone === "watch" && (m.value ?? 9) < SLEEP_REFERENCE_H) return `平均每晚只睡 ${now} 小时`;
  if (!moved) return `${m.label}${stage === "short" ? `平均 ${now} ${m.unit}` : "基本稳定"}`;
  return `${m.label}${/[A-Za-z]$/.test(m.label) ? " " : ""}${m.delta! > 0 ? "在上升" : "在下降"}`;
}

const ACTION: Partial<Record<ReportMetric, (i: ReportInput) => { title: string; detail: string }>> = {
  sleep: (i) => ({ title: i.usualBedLocal ? `今晚比平常的 ${i.usualBedLocal} 早 30 分钟上床` : "今晚早 30 分钟上床", detail: "先连续做 3 晚，再回来看短期报告有没有变化。" }),
  resting_heart_rate: () => ({ title: "安排一天轻量日，少陪打", detail: "静息心率上升常见于疲劳、睡眠不足或生病。连续一周不降或身体不舒服，请问医生。" }),
  hrv_sdnn: () => ({ title: "这两天自己的训练降一档", detail: "HRV 下降常和疲劳、睡眠少一起出现。单独一项不说明问题，结合你的感受看。" }),
  teaching: () => ({ title: "下周留出半天不排课", detail: "教学量比之前多了四分之一以上，给身体一点恢复时间。" }),
  readiness: () => ({ title: "今天示范以口述为主，少陪打", detail: "你最近自己觉得恢复不好，先减一点消耗。" }),
  body_mass: () => ({ title: "固定早上起床后称重，每周 3 次", detail: "体重正在离开你设的目标，先把趋势看准再调整饮食。" }),
};

export function buildStage(stage: Stage, input: ReportInput): StageReport {
  const metrics = ORDER.map((m) => (stage === "short" ? shortMetric(m, input) : trendMetric(stage, m, input)));
  const ready = metrics.filter((m) => m.ready);
  const get = (k: ReportMetric) => ready.find((m) => m.metric === k);
  const span = STAGE_LABEL[stage].span;

  const findings: StageFinding[] = [];
  const teach = get("teaching"); const sleep = get("sleep");
  const paired = teach?.tone === "watch" && sleep?.delta != null && sleep.delta <= -REPORT_METRICS.sleep.minDelta;
  if (paired) {
    // The one link a coach cares about most. Stated as happening together, not as cause.
    findings.push({ metric: "sleep", tone: "watch", title: "课多了，同时睡得少了", detail: `教学${teach!.reading}；睡眠${sleep!.reading}。两者同时发生，不一定是因果。` });
  }
  const rank: Record<Tone, number> = { alert: 0, watch: 1, good: 2, neutral: 3 };
  for (const m of [...ready].sort((a, b) => rank[a.tone] - rank[b.tone])) {
    if (findings.length >= 3) break;
    if (paired && (m.metric === "sleep" || m.metric === "teaching")) continue;
    findings.push({ metric: m.metric, tone: m.tone, title: titleFor(stage, m), detail: `${m.reading}。` });
  }

  const watch = findings.find((f) => f.tone === "watch");
  const headline = !ready.length ? (metrics.some((m) => m.n) ? `${span}的数据还不够下结论，先看已有的数字` : `${span}还没有数据`)
    : watch ? `${span}最值得留意：${watch.title}`
      : `${span}能看到的 ${ready.length} 项都没有需要留意的变化`;
  return { stage, headline, findings, action: watch ? ACTION[watch.metric]?.(input) ?? null : null, metrics, readyCount: ready.length };
}

export function isStage(v: unknown): v is Stage {
  return typeof v === "string" && (STAGES as readonly string[]).includes(v);
}
