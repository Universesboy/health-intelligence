// The /privacy switch that lets Time Pilot read the recovery summary, and the list of reads.
// Kept in its own file so .github/sensitive-paths.txt can cover the consent route.
import type { Hono } from "hono";
import type { AppEnv } from "../lib/auth";
import { setSharing, sharingState } from "../lib/recovery";
import { esc } from "./html";
import { localStamp } from "../lib/time";
import { icon } from "./icons";

const RESULT_ZH: Record<string, string> = { ok: "已读取", not_granted: "已拒绝（未开启）", invalid_request: "请求无效", error: "出错" };

export async function sharingCard(db: D1Database, tz: string) {
  const share = await sharingState(db);
  return `<section class="card" id="sharing"><div class="card-head"><div><h2>${icon("shield", 18)} 与 Time Pilot 共享恢复摘要</h2>
<p>打开后，Time Pilot 每天只能读到一个词（良好 / 留意 / 数据不足）和一句原因，用来在恢复差的日子少排深度工作。不会给出任何数值、睡眠时长、心率或签到内容。默认关闭，随时可以关。</p></div>
<span class="badge ${share.on ? "success" : "neutral"}">${share.on ? "已开启" : "已关闭"}</span></div>
<form method="post" action="/sharing/time-pilot" class="actions"><input type="hidden" name="on" value="${share.on ? "0" : "1"}">
<button class="btn ${share.on ? "secondary" : "primary"}">${share.on ? "关闭共享" : "允许 Time Pilot 读取恢复摘要"}</button>
${share.on && share.grantedAt ? `<span class="hint">开启于 ${esc(localStamp(share.grantedAt, tz))}</span>` : ""}</form>
<h3 class="small" style="margin:16px 0 8px">最近的读取记录</h3>${share.reads.length ? `<ul class="list">${share.reads.map((r) => `<li><span class="ico">${icon("file", 16)}</span>
<div><strong>${esc(localStamp(r.at, tz))} · ${esc(RESULT_ZH[r.result] ?? r.result)}</strong><span class="sub">${esc(r.range_from ?? "—")} 至 ${esc(r.range_to ?? "—")} · ${Number(r.days)} 天 · ${esc(r.purpose ?? "未说明用途")}</span></div><span></span></li>`).join("")}</ul>`
    : '<p class="empty">还没有读取记录</p>'}<p class="hint">每一次读取（包括被拒绝的）都会记在这里，记录不能修改或删除。</p></section>`;
}

/** Same-origin check for the consent form: Origin, else Sec-Fetch-Site, else Referer (older browsers). */
function sameOrigin(req: Request) {
  const own = new URL(req.url).origin;
  const origin = req.headers.get("origin");
  if (origin) return origin === own;
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const referer = req.headers.get("referer");
  if (!referer) return false;
  try { return new URL(referer).origin === own; } catch { return false; }
}

export function registerSharing(app: Hono<AppEnv>) {
  app.post("/sharing/time-pilot", async (c) => {
    // A page elsewhere must not be able to switch sharing on.
    if (!sameOrigin(c.req.raw)) return c.text("Forbidden", 403);
    const form = await c.req.parseBody();
    if (form.on !== "1" && form.on !== "0") return c.text("Bad request", 400);
    await setSharing(c.env.DB, form.on === "1");
    return c.redirect("/privacy#sharing", 303);
  });
}
