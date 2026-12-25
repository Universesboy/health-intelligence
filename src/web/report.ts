// /report: the staged report (短期 / 中期 / 长期). Rules live in lib/report.ts; this file only loads and draws.
import type { Hono } from "hono";
import type { AppEnv } from "../lib/auth";
import { addDays, localDate } from "../lib/time";
import { buildStage, fmtNum, isStage, REPORT_METRICS, reportFrom, STAGES, STAGE_LABEL, type MetricReport, type ReportMetric, type Stage } from "../lib/report";
import { all, getProfile, getSeries, one } from "./data";
import { bucketChart } from "./charts";
import { connectBanner, CONNECT_LABELS, haeState } from "./connect";
import { esc, page } from "./html";
import { icon, type IconName } from "./icons";
import { coachchalkStatus } from "./pages";

const LOOK: Record<ReportMetric, { icon: IconName; color: string }> = {
  sleep: { icon: "moon", color: "var(--series-sleep)" }, resting_heart_rate: { icon: "heart", color: "var(--series-body)" },
  hrv_sdnn: { icon: "heart", color: "var(--series-recovery)" }, exercise_minutes: { icon: "dumbbell", color: "var(--series-activity)" },
  steps: { icon: "footprints", color: "var(--series-activity)" }, teaching: { icon: "whistle", color: "var(--series-load)" },
  readiness: { icon: "battery", color: "var(--series-recovery)" }, body_mass: { icon: "scale", color: "var(--series-body)" },
};
const SERIES = ["sleep_hours_device", "sleep_hours_self", "coaching_minutes", ...Object.keys(REPORT_METRICS).filter((k) => k !== "sleep" && k !== "teaching")];
/** Where a metric with no data at all comes from. */
const SOURCE: Record<ReportMetric, string> = {
  sleep: "戴着手表睡觉，或起床后一句话记录", resting_heart_rate: "Apple Watch 自动测", hrv_sdnn: "Apple Watch 自动测", exercise_minutes: "Apple Watch 自动测",
  steps: "手机或手表自动记录", teaching: "在 Coachchalk「工时」页打开共享", readiness: "在今天页点一下恢复感受", body_mass: "在记录页输入，或用能写入 Apple Health 的秤",
};
/** Day values are "小时" or "分钟", not "小时/晚": the chart is already one bar per day. */
const barUnit = (m: MetricReport) => (m.metric === "teaching" ? "小时" : m.unit.replace(/\/.*$/, "") || "分");
const date = (d: string) => `${Number(d.slice(5, 7))} 月 ${Number(d.slice(8))} 日`;

function badge(m: MetricReport) {
  if (!m.ready) return "";
  const word = m.tone === "good" ? ["success", "不错"] : m.tone === "watch" || m.tone === "alert" ? ["warning", "留意"] : ["neutral", "平稳"];
  if (m.tone === "neutral" && m.delta === null) return ""; // nothing was compared, so nothing can be called steady
  return `<span class="badge ${word[0]}">${m.tone === "neutral" && Math.abs(m.delta!) >= REPORT_METRICS[m.metric].minDelta ? "有变化" : word[1]}</span>`;
}

function card(stage: Stage, m: MetricReport) {
  const look = LOOK[m.metric];
  const value = m.value === null ? '<p class="metric-value none">未记录</p>' : `<p class="metric-value">${fmtNum(m.value, m.digits)}<small>${esc(m.unit)}</small></p>`;
  const spark = m.buckets.some((b) => b.value !== null) ? bucketChart(m.buckets, look.color, `${m.label}，${STAGE_LABEL[stage].span}`, stage === "short" ? barUnit(m) : m.unit, m.digits) : "";
  const lastRaw = m.last && m.metric === "teaching" ? `${fmtNum(m.last.value / 60, 1)} 小时` : m.last ? `${fmtNum(m.last.value, m.digits)} ${barUnit(m)}` : "";
  const lines = [m.reading, m.unlock, m.value === null ? (m.last ? `最近一次是 ${date(m.last.date)}：${lastRaw}` : `怎么来：${SOURCE[m.metric]}`) : null].filter(Boolean) as string[];
  return `<section class="card metric-card" style="--accent:${look.color}"><div class="metric-head"><h3>${icon(look.icon, 16)}${esc(m.label)}</h3>${badge(m)}</div>
${value}${spark}<p class="reading">${lines.map(esc).join("。")}。${m.preliminary && m.ready ? ' <span class="hint">初步，满 14 天后改用你自己的平常水平</span>' : ""}</p></section>`;
}

export function registerReport(app: Hono<AppEnv>) {
  app.get("/report", async (c) => {
    const db = c.env.DB; const today = localDate(new Date(), c.env.LOCAL_TIME_ZONE);
    const stage: Stage = isStage(c.req.query("stage")) ? c.req.query("stage") as Stage : "short";
    const [series, profile, work, job, hae, nights, every] = await Promise.all([
      getSeries(db, reportFrom(today), SERIES), getProfile(db),
      one<{ first: string | null; last: string | null }>(db, "SELECT MIN(local_date) AS first, MAX(local_date) AS last FROM work_daily"),
      one<{ detail: string | null }>(db, "SELECT detail FROM job_runs WHERE job = 'hourly' ORDER BY ran_at DESC LIMIT 1"),
      haeState(db),
      one<{ n: number; core: number | null; deep: number | null; rem: number | null; awake: number | null }>(db,
        `SELECT COUNT(*) AS n, AVG(core_h) AS core, AVG(deep_h) AS deep, AVG(rem_h) AS rem, AVG(awake_h) AS awake FROM (
           SELECT core_h, deep_h, rem_h, awake_h, ROW_NUMBER() OVER (PARTITION BY local_date ORDER BY total_sleep_h DESC) AS pick
           FROM sleep_sessions WHERE local_date >= ? AND deep_h IS NOT NULL) WHERE pick = 1`, addDays(today, stage === "short" ? -6 : stage === "mid" ? -27 : -364)),
      all<{ metric: string; value: number; unit: string; local_date: string; days: number }>(db,
        `SELECT metric, value, unit, local_date, days FROM (SELECT metric, value, unit, local_date, COUNT(*) OVER (PARTITION BY metric) AS days,
           ROW_NUMBER() OVER (PARTITION BY metric ORDER BY local_date DESC) AS pick FROM daily_metrics WHERE local_date >= ?) WHERE pick = 1`, reportFrom(today)),
    ]);
    // The hourly sync covers every day up to now; when it is off, only days up to the last one received are known.
    const workUntil = coachchalkStatus(job?.detail) === "ok" ? today : work?.last ?? null;
    const input = { today, series, workSince: work?.first ?? null, workUntil, usualBedLocal: profile?.usual_bed_local ?? null, targetWeightKg: profile?.target_weight_kg ?? null };
    const all3 = Object.fromEntries(STAGES.map((s) => [s, buildStage(s, input)])) as Record<Stage, ReturnType<typeof buildStage>>;
    const r = all3[stage];
    const banner = connectBanner(hae);

    const tabs = `<nav class="stage-tabs" aria-label="报告阶段">${STAGES.map((s) => `<a href="/report?stage=${s}"${s === stage ? ' aria-current="true"' : ""}><strong>${STAGE_LABEL[s].name}</strong><small>${STAGE_LABEL[s].span}</small><small>${all3[s].readyCount ? `${all3[s].readyCount}/${all3[s].metrics.length} 项可看` : "还在积累"}</small></a>`).join("")}</nav>`;

    // One next step: data has to arrive before anything else is worth doing.
    const next = r.action ? { ...r.action, href: "", go: "" }
      : !hae.lastProcessed || banner ? { title: "先恢复手表和手机的数据", detail: "补传过去的数据后，三个阶段会立刻有内容。", href: "/connect", go: "去连接" }
        : r.readyCount < 3 ? { title: "补传过去半年到一年的数据", detail: "不用等，手表里已有的历史传上来就能看。", href: "/connect#history", go: "看步骤" } : null;
    const hero = `<section class="board-wrap" aria-labelledby="verdict"><div class="board solo"><div><p class="eyebrow">${STAGE_LABEL[stage].name}报告 · ${STAGE_LABEL[stage].span}</p>
<h2 id="verdict" style="margin-top:6px;font-size:var(--text-xl)">${esc(r.headline)}</h2>
${r.findings.length ? `<ul class="focus-list">${r.findings.map((f) => `<li class="focus-item ${f.tone}"><span class="dot">${icon(LOOK[f.metric].icon, 16)}</span><div><strong>${esc(f.title)}</strong><span>${esc(f.detail)}</span></div></li>`).join("")}</ul>` : ""}
${next ? `<div class="next"><div><strong>下一步：${esc(next.title)}</strong><span>${esc(next.detail)}</span></div>${next.href ? `<a class="btn accent" href="${next.href}">${next.go}</a>` : ""}</div>` : ""}</div></div></section>`;

    const withData = r.metrics.filter((m) => m.value !== null); const without = r.metrics.filter((m) => m.value === null);
    const h1 = (v: number | null | undefined) => (v == null ? "未记录" : `${fmtNum(v, 1)} 小时`);
    const stages = nights?.n ? `<section class="card"><div class="card-head"><div><h2>${icon("moon", 18)} 睡眠阶段</h2><p>${STAGE_LABEL[stage].span}里 ${nights.n} 晚的平均，来自手表</p></div></div>
<div class="table-wrap"><table><tr><th>深睡</th><th>核心睡眠</th><th>快速眼动</th><th>醒着</th></tr><tr class="num"><td>${h1(nights.deep)}</td><td>${h1(nights.core)}</td><td>${h1(nights.rem)}</td><td>${h1(nights.awake)}</td></tr></table></div>
<p class="hint" style="margin-top:8px">手表对阶段的判断是估算，看长期变化比看某一晚有用。</p></section>` : "";
    const rows = every.filter((e) => CONNECT_LABELS[e.metric]).sort((a, b) => CONNECT_LABELS[a.metric]!.localeCompare(CONNECT_LABELS[b.metric]!, "zh-CN"));
    const UNIT: Record<string, string> = { count: "", "count/min": "次/分钟", min: "分钟", "%": "%" };
    const everything = rows.length ? `<details class="card"><summary>手机和手表的全部指标（${rows.length} 项）</summary><div class="table-wrap" style="margin-top:12px"><table><tr><th>指标</th><th>最近一次</th><th>日期</th><th>近 1 年天数</th></tr>
${rows.map((e) => `<tr><td>${esc(CONNECT_LABELS[e.metric])}</td><td class="num">${fmtNum(e.value, 1)} ${esc(UNIT[e.unit] ?? e.unit)}</td><td>${esc(e.local_date)}</td><td class="num">${e.days}</td></tr>`).join("")}</table></div></details>` : "";

    return c.html(page("报告", `${tabs}
${hero}
${banner}
${withData.length ? `<div class="grid two">${withData.map((m) => card(stage, m)).join("")}</div>` : ""}
${stages}
${without.length ? `<div class="section-title"><h2>${STAGE_LABEL[stage].span}没有数据的项目</h2></div><section class="card"><ul class="list">${without.map((m) => `<li><span class="ico">${icon(LOOK[m.metric].icon, 16)}</span><div><strong>${esc(m.label)}</strong><span class="sub">${m.last ? `最近一次是 ${date(m.last.date)}` : `怎么来：${esc(SOURCE[m.metric])}`}。${esc(m.unlock ?? "")}</span></div><span></span></li>`).join("")}</ul></section>` : ""}
${everything}
<div class="notice">${icon("info", 18)}<div><strong>怎么看这份报告</strong><br><span class="small muted">短期满 3 天就有小结，中期要两周各有 3 天，长期要两个月各有 8 天（教学按完整的周算）。参考范围：成人每晚睡 7 小时以上（美国睡眠医学会），静息心率 60–100（Mayo Clinic）。这不是医疗诊断。<a href="/insights">看每条结论的计算细节</a></span></div></div>`,
    { path: "/report", subtitle: "先看短期，再看趋势" }));
  });
}
