// Page shell and design system. Token names match Coachchalk (app/globals.css) so both apps share
// one brand language: Board green for structure, Chalk lime as accent, Paper as the page.
// Coach Health adds a calmer health palette and a few depth effects. See docs/DESIGN_SYSTEM.md.
import { icon, type IconName } from "./icons";
import { BRAND, logoSvg, TILE_RADIUS } from "./brand";
import { BRAND_DIGITS_WOFF2 } from "./brand-digits";

export function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const FONTS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap";

export const CSS = String.raw`
@font-face{font-family:"Brand Digits";src:url(data:font/woff2;base64,${BRAND_DIGITS_WOFF2}) format("woff2");font-weight:400 700;font-display:swap;unicode-range:U+0030-0039,U+002C,U+002E,U+003A}
:root{
  color-scheme:light dark;
  /* Shared with Coachchalk */
  --color-bg:#f3f1e7;--color-surface:#ffffff;--color-surface-muted:#efede3;--color-surface-hover:#f9f8f3;
  --color-border:#e0ddd0;--color-border-strong:#cbc7b6;--color-border-input:#8a8d82;
  --color-text:#1e2a24;--color-text-secondary:#4b5650;--color-text-muted:#5e6b64;
  --color-brand:#1e2a24;--color-brand-hover:#2c3b33;--color-brand-soft:#eef6d8;--color-brand-border:#cfe3a0;
  --color-accent:#c8f169;--color-accent-hover:#b8e553;--color-on-brand:#c8f169;
  --color-success:#1f7a4d;--color-success-soft:#e7f4ec;--color-warning:#9a5b00;--color-warning-soft:#fdf3e1;
  --color-danger:#b42318;--color-danger-soft:#fdecea;--color-danger-border:#f0bdb7;--color-info:#1d5fa8;--color-info-soft:#e8f1fb;
  --color-focus:#1d5fa8;--color-on-danger:#ffffff;--color-brand-ink:#1e2a24;--color-board:#1e2a24;--ring-track:var(--color-surface-muted);
  /* Translucent bars and app-layer details that change with the theme */
  --glass:rgba(255,255,255,.72);--glass-strong:rgba(255,255,255,.9);--glass-flat:rgba(255,255,255,.6);
  --topbar-bg:rgba(243,241,231,.78);--topbar-border:rgba(224,221,208,.7);--board-layer:#2a3a31;--board-edge:transparent;
  --notice-info-border:#b9d1ee;--notice-success-border:#b4dac3;
  --glow-1:rgba(200,241,105,.20);--glow-2:rgba(85,96,214,.07);--ring-face-1:#ffffff;--ring-face-2:#eef0e6;
  --font-sans:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif;
  --font-display:"Brand Digits","Space Grotesk","Inter","PingFang SC","Noto Sans SC",system-ui,sans-serif;
  --text-xs:12px;--text-sm:13px;--text-base:14px;--text-md:15px;--text-lg:17px;--text-xl:20px;--text-2xl:26px;--text-3xl:34px;
  --space-1:4px;--space-2:8px;--space-3:12px;--space-4:16px;--space-5:20px;--space-6:24px;--space-8:32px;
  --radius-sm:6px;--radius-md:8px;--radius-lg:12px;--radius-xl:18px;--radius-full:999px;
  --control-h:40px;--duration:160ms;--ease:cubic-bezier(.2,.7,.2,1);
  --sidebar-w:232px;--content-max:1160px;--mobile-nav-h:64px;
  /* Coach Health: data series and depth */
  --series-sleep:#5560d6;--series-sleep-soft:#e9eafb;
  --series-activity:#2f8f5b;--series-activity-soft:#e3f2e8;
  --series-load:#b86e0b;--series-load-soft:#fbefdc;
  --series-body:#2a73a8;--series-body-soft:#e4eff8;
  --series-recovery:#0f8f7a;--series-recovery-soft:#dff3ef;
  --band:rgba(30,42,36,.07);
  --band-strong:rgba(30,42,36,.18);
  --shadow-xs:0 1px 2px rgba(23,32,28,.05);
  --shadow-card:0 1px 0 rgba(255,255,255,.7) inset,0 1px 2px rgba(23,32,28,.05),0 8px 24px -12px rgba(23,32,28,.18);
  --shadow-lift:0 1px 0 rgba(255,255,255,.7) inset,0 2px 4px rgba(23,32,28,.06),0 22px 40px -18px rgba(23,32,28,.32);
  --shadow-board:0 2px 0 rgba(255,255,255,.06) inset,0 30px 60px -28px rgba(10,20,15,.65),0 10px 20px -12px rgba(10,20,15,.4);
}
/* DESIGN.md › Colors › Dark theme (colors.dark.*): follows the phone's setting. */
@media (prefers-color-scheme:dark){:root{
  --color-bg:#121915;--color-surface:#1a231e;--color-surface-muted:#212b25;--color-surface-hover:#232e28;
  --color-border:#2f3b34;--color-border-strong:#45524b;--color-border-input:#7f8c85;
  --color-text:#eceee4;--color-text-secondary:#c4ccc5;--color-text-muted:#a2ada6;
  --color-brand:#2b3c32;--color-brand-hover:#354a3e;--color-brand-soft:#26321c;--color-brand-border:#4b6127;
  --color-success:#5fc98e;--color-success-soft:#163021;--color-warning:#f2b45a;--color-warning-soft:#33260f;
  --color-danger:#ff8f85;--color-danger-soft:#3b1b18;--color-danger-border:#6e2f29;--color-info:#82b8f2;--color-info-soft:#14273c;
  --color-focus:#82b8f2;--color-on-danger:#1a0f0d;--color-brand-ink:#c8f169;--ring-track:#45524b;
  --series-sleep:#949bf2;--series-sleep-soft:#20223f;
  --series-activity:#5fc98e;--series-activity-soft:#163021;
  --series-load:#f2a94f;--series-load-soft:#33260f;
  --series-body:#74b4e4;--series-body-soft:#14273c;
  --series-recovery:#4fd2ba;--series-recovery-soft:#12302a;
  --band:rgba(236,238,228,.08);--band-strong:rgba(236,238,228,.2);
  --shadow-xs:none;--shadow-card:none;--shadow-lift:0 12px 28px -16px rgba(0,0,0,.7);
  --glass:rgba(26,35,30,.78);--glass-strong:rgba(26,35,30,.92);--glass-flat:rgba(26,35,30,.6);
  --topbar-bg:rgba(18,25,21,.8);--topbar-border:rgba(47,59,52,.8);--board-layer:#1f2b25;--board-edge:#45524b;
  --notice-info-border:#2b4a6b;--notice-success-border:#2a5a3c;
  --glow-1:rgba(200,241,105,.06);--glow-2:rgba(85,96,214,.08);--ring-face-1:#212b25;--ring-face-2:#1a231e;
}}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;background:var(--color-bg);scroll-padding-bottom:calc(var(--mobile-nav-h) + env(safe-area-inset-bottom) + 16px)}
body{margin:0;min-height:100dvh;color:var(--color-text);font:var(--text-md)/1.55 var(--font-sans);-webkit-font-smoothing:antialiased;
  background:
    radial-gradient(1200px 600px at 85% -10%,var(--glow-1),transparent 60%),
    radial-gradient(900px 500px at -10% 30%,var(--glow-2),transparent 60%),
    var(--color-bg);background-attachment:fixed}
h1,h2,h3{margin:0;font-weight:600;line-height:1.3}
h1{font-family:var(--font-display);font-size:var(--text-2xl);letter-spacing:-.015em}
h2{font-family:var(--font-display);font-size:var(--text-lg);letter-spacing:-.01em}
h3{font-size:var(--text-md)}
p{margin:0}
a{color:inherit}
:focus-visible{outline:2px solid var(--color-focus);outline-offset:2px}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.icon{display:inline-block;flex:none;vertical-align:-.15em}
.num{font-family:var(--font-display);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.muted{color:var(--color-text-muted)}
.small{font-size:var(--text-sm)}

/* Shell */
.sidebar{position:fixed;inset:0 auto 0 0;z-index:30;display:flex;flex-direction:column;gap:var(--space-6);width:var(--sidebar-w);
  padding:20px 12px 16px;border-right:1px solid var(--color-border);background:var(--glass);backdrop-filter:saturate(1.2) blur(12px)}
.brand-lockup{display:flex;align-items:center;gap:10px;padding:4px 8px;text-decoration:none}
.brand-lockup strong{display:block;font:700 16px/1.2 var(--font-display);letter-spacing:-.02em}
.brand-lockup small{display:block;color:var(--color-text-muted);font-size:var(--text-xs)}
.brand-mark{display:inline-grid;flex:none;width:32px;height:32px;border-radius:22.5%;box-shadow:0 4px 10px -4px rgba(30,42,36,.5)}
.nav{display:grid;gap:2px}
.nav a{display:flex;align-items:center;gap:10px;min-height:40px;padding:8px 10px;border-radius:var(--radius-md);color:var(--color-text-secondary);
  font-size:var(--text-base);font-weight:500;text-decoration:none;transition:background-color var(--duration),color var(--duration)}
.nav a:hover{background:var(--color-surface-muted);color:var(--color-text)}
.nav a[aria-current=page]{background:var(--color-brand-soft);color:var(--color-brand-ink);font-weight:600}
.nav-label{margin:8px 10px 4px;color:var(--color-text-muted);font-size:var(--text-xs);font-weight:600;letter-spacing:.04em}
.sidebar-foot{margin-top:auto;padding:12px 10px 0;border-top:1px solid var(--color-border);color:var(--color-text-muted);font-size:var(--text-xs);line-height:1.5}
.sidebar-foot a{color:var(--color-text-secondary)}
.stage{margin-left:var(--sidebar-w);min-height:100dvh}
.topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:var(--space-4);min-height:60px;
  padding:10px max(32px,calc((100% - var(--content-max))/2 + 32px));border-bottom:1px solid var(--topbar-border);background:var(--topbar-bg);backdrop-filter:blur(14px)}
.topbar .title{display:grid}.topbar .title small{color:var(--color-text-muted);font-size:var(--text-sm)}
.topbar h1{font-size:var(--text-xl)}
.content{display:flex;flex-direction:column;gap:var(--space-5);max-width:var(--content-max);margin:0 auto;padding:24px 32px 64px}
.mobile-nav,.mobile-brand{display:none}

/* Surfaces */
.card{position:relative;border:1px solid var(--color-border);border-radius:var(--radius-xl);background:var(--color-surface);padding:var(--space-5);box-shadow:var(--shadow-card)}
.card.flat{box-shadow:none;background:var(--glass-flat)}
.card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-3);margin-bottom:var(--space-4)}
.card-head p{margin-top:2px;color:var(--color-text-muted);font-size:var(--text-sm)}
.grid{display:grid;gap:var(--space-4)}
.grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.grid.split{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}
.section-title{display:flex;align-items:baseline;justify-content:space-between;gap:var(--space-3);margin-top:var(--space-2)}
.section-title p{color:var(--color-text-muted);font-size:var(--text-sm)}

/* The Board: the dark hero slab with stacked sheets behind it for depth. */
.board-wrap{position:relative;perspective:1400px}
.board-wrap::before,.board-wrap::after{content:"";position:absolute;left:18px;right:18px;border-radius:var(--radius-xl);background:var(--board-layer);z-index:0}
.board-wrap::before{bottom:-8px;opacity:.55;transform:scale(.985)}
.board-wrap::after{bottom:-15px;left:36px;right:36px;opacity:.28;transform:scale(.97)}
.board{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(260px,1fr);gap:var(--space-6);padding:28px;border-radius:var(--radius-xl);
  color:#eef3ea;background:
    radial-gradient(600px 300px at 100% 0%,rgba(200,241,105,.16),transparent 60%),
    radial-gradient(500px 260px at 0% 100%,rgba(85,96,214,.18),transparent 65%),
    linear-gradient(160deg,#24332b 0%,#1a251f 55%,#16201b 100%);
  box-shadow:0 0 0 1px var(--board-edge),var(--shadow-board);transform:rotateX(1.2deg);transform-origin:50% 100%;transition:transform .5s var(--ease)}
.board-wrap:hover .board{transform:rotateX(0deg) translateY(-2px)}
.board h1,.board h2{color:#fff}
.board .eyebrow{color:var(--color-accent);font-size:var(--text-xs);font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.board .lede{margin-top:6px;color:#c5d0c8;font-size:var(--text-md)}
.focus-list{display:grid;gap:10px;margin:18px 0 0;padding:0;list-style:none}
.focus-item{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;padding:12px 14px;border:1px solid rgba(255,255,255,.08);border-radius:var(--radius-lg);
  background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));box-shadow:0 1px 0 rgba(255,255,255,.05) inset}
.focus-item .dot{display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:rgba(200,241,105,.14);color:var(--color-accent)}
.focus-item.watch .dot{background:rgba(255,196,102,.16);color:#ffc466}
.focus-item.alert .dot{background:rgba(255,120,110,.2);color:#ff8a80}
.focus-item strong{display:block;color:#fff;font-weight:600}
.focus-item span{display:block;margin-top:2px;color:#b9c5bd;font-size:var(--text-sm)}

/* Isometric status stack: three plates (sleep, load, body); colour = status, label beside it. */
.stack{position:relative;display:grid;align-content:center;justify-items:center;min-height:240px}
.stack-scene{position:relative;width:180px;height:180px;transform:rotateX(58deg) rotateZ(-42deg);transform-style:preserve-3d}
.plate{position:absolute;inset:0;border-radius:22px;border:1px solid rgba(255,255,255,.18);
  background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.03));box-shadow:0 0 0 1px rgba(0,0,0,.15) inset,-14px 14px 28px rgba(0,0,0,.35);transition:transform .6s var(--ease)}
.plate::after{content:"";position:absolute;inset:18%;border-radius:14px;background:var(--plate,rgba(255,255,255,.12));opacity:.9;box-shadow:0 0 30px var(--plate,transparent)}
.plate.p1{transform:translateZ(0)}.plate.p2{transform:translateZ(36px)}.plate.p3{transform:translateZ(72px)}
.board-wrap:hover .plate.p2{transform:translateZ(44px)}.board-wrap:hover .plate.p3{transform:translateZ(88px)}
.stack-legend{display:grid;gap:6px;width:100%;max-width:280px;margin-top:6px;padding:0;list-style:none;font-size:var(--text-sm)}
.stack-legend li{display:grid;grid-template-columns:10px minmax(0,1fr) auto;align-items:center;gap:8px;color:#c5d0c8}
.stack-legend i{width:10px;height:10px;border-radius:3px;background:var(--plate)}
.stack-legend b{color:#fff;font-weight:600}
/* A value breaks only at its spaces ("教学 185 / 分钟", never "分 / 钟"); the date is quieter than the value. */
.stack-legend b{word-break:keep-all;overflow-wrap:anywhere}.stack-legend b small{font-weight:400;font-size:var(--text-xs);opacity:.75}

/* Metric tiles */
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:var(--space-3)}
.tile{position:relative;display:grid;gap:6px;padding:16px;border:1px solid var(--color-border);border-radius:var(--radius-lg);background:var(--color-surface);
  box-shadow:var(--shadow-card);text-decoration:none;transition:transform var(--duration) var(--ease),box-shadow var(--duration) var(--ease)}
a.tile:hover{transform:translateY(-2px);box-shadow:var(--shadow-lift)}
.tile .label{display:flex;align-items:center;gap:6px;color:var(--color-text-secondary);font-size:var(--text-sm);font-weight:500}
.tile .label .icon{color:var(--accent,var(--color-text-muted))}
.tile .value{font:600 var(--text-2xl)/1.1 var(--font-display);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.tile .value small{margin-left:3px;color:var(--color-text-muted);font:500 var(--text-sm) var(--font-sans)}
.tile .meta{color:var(--color-text-muted);font-size:var(--text-xs)}
.tile .spark{height:34px}
.tile.missing .value{color:var(--color-text-muted);font-size:var(--text-lg)}
.delta{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:var(--radius-full);font-size:var(--text-xs);font-weight:600}
.delta.good{background:var(--color-success-soft);color:var(--color-success)}
.delta.watch{background:var(--color-warning-soft);color:var(--color-warning)}
.delta.neutral{background:var(--color-surface-muted);color:var(--color-text-secondary)}

/* Badges, chips, buttons, inputs */
.badge{display:inline-flex;align-items:center;gap:4px;min-height:22px;padding:2px 8px;border-radius:var(--radius-full);font-size:var(--text-xs);font-weight:600;white-space:nowrap}
.badge.brand{background:var(--color-brand-soft);color:var(--color-brand-ink)}
.badge.success{background:var(--color-success-soft);color:var(--color-success)}
.badge.warning{background:var(--color-warning-soft);color:var(--color-warning)}
.badge.info{background:var(--color-info-soft);color:var(--color-info)}
.badge.neutral{background:var(--color-surface-muted);color:var(--color-text-secondary)}
.badge.danger{background:var(--color-danger-soft);color:var(--color-danger)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:var(--control-h);padding:0 16px;border:1px solid transparent;border-radius:var(--radius-md);
  font:600 var(--text-base) var(--font-sans);text-decoration:none;cursor:pointer;transition:background-color var(--duration),transform var(--duration),box-shadow var(--duration)}
.btn:active{transform:translateY(1px)}
.btn.primary{background:var(--color-brand);color:var(--color-on-brand);box-shadow:0 1px 0 rgba(255,255,255,.08) inset,0 6px 14px -8px rgba(30,42,36,.7)}
.btn.primary:hover{background:var(--color-brand-hover)}
.btn.accent{background:var(--color-accent);color:var(--color-board)}
.btn.accent:hover{background:var(--color-accent-hover)}
.btn.secondary{border-color:var(--color-border-strong);background:var(--color-surface);color:var(--color-text)}
.btn.secondary:hover{background:var(--color-surface-hover)}
.btn.ghost{background:transparent;color:var(--color-text-secondary)}
.btn.ghost:hover{background:var(--color-surface-muted)}
.btn.danger{background:var(--color-danger);color:var(--color-on-danger)}
.btn.sm{min-height:32px;padding:0 12px;font-size:var(--text-sm)}
.btn.icon-only{width:32px;min-height:32px;padding:0}
label.field{display:grid;gap:6px;color:var(--color-text-secondary);font-size:var(--text-sm);font-weight:500}
input,select,textarea{width:100%;min-height:var(--control-h);padding:8px 12px;border:1px solid var(--color-border-input);border-radius:var(--radius-md);background:var(--color-surface);
  color:var(--color-text);font:inherit;font-size:16px}
textarea{min-height:auto;resize:vertical}
input[type=checkbox],input[type=radio]{width:auto;min-height:auto}
.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-3) var(--space-4)}
.form-grid .full{grid-column:1/-1}
.actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.hint{color:var(--color-text-muted);font-size:var(--text-xs)}
/* One-tap scales */
.scale{display:flex;gap:6px;flex-wrap:wrap;border:0;margin:0;padding:0}
.scale legend{width:100%;margin-bottom:6px;color:var(--color-text-secondary);font-size:var(--text-sm);font-weight:500}
.scale label{position:relative}
.scale input{position:absolute;opacity:0;pointer-events:none}
.scale span{display:grid;place-items:center;min-width:44px;height:40px;padding:0 10px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);background:var(--color-surface);
  font-weight:600;font-size:var(--text-sm);cursor:pointer;transition:all var(--duration)}
.scale span small{display:block;font-weight:500;font-size:10px;color:var(--color-text-muted)}
.scale input:checked+span{border-color:var(--color-brand-ink);background:var(--color-board);color:var(--color-accent);box-shadow:0 6px 14px -8px rgba(30,42,36,.8)}
.scale input:checked+span small{color:#c5d0c8}
.scale input:focus-visible+span{outline:2px solid var(--color-focus);outline-offset:2px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border:1px solid var(--color-border-strong);border-radius:var(--radius-full);background:var(--color-surface);
  font-size:var(--text-sm);font-weight:500;cursor:pointer}
.chip input{width:auto;min-height:0;margin:0}
.chip:has(input:checked){border-color:var(--color-brand-ink);background:var(--color-brand-soft)}
button.chip:hover{background:var(--color-surface-hover)}
details.more{border-top:1px solid var(--color-border);margin-top:var(--space-4);padding-top:var(--space-3)}
details.more summary{cursor:pointer;color:var(--color-text-secondary);font-size:var(--text-sm);font-weight:600;list-style:none}
details.more summary::-webkit-details-marker{display:none}
details.more summary::before{content:"+ "}
details.more[open] summary::before{content:"− "}

/* Sentence entry */
.say{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:8px;border:1px solid var(--color-border);border-radius:var(--radius-lg);background:var(--color-surface);box-shadow:var(--shadow-card)}
.say input{border:0;min-height:44px;background:transparent;box-shadow:none}
.say input:focus{outline:none}
.say:focus-within{border-color:var(--color-brand-ink);box-shadow:0 0 0 3px rgba(200,241,105,.5),var(--shadow-card)}

/* Lists and tables */
.list{display:grid;margin:0;padding:0;list-style:none}
.list>li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--color-border)}
.list>li:first-child{border-top:0}
.list .ico{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--soft,var(--color-surface-muted));color:var(--accent,var(--color-text-secondary))}
.list strong{display:block;font-weight:600}
.list span.sub{display:block;color:var(--color-text-muted);font-size:var(--text-sm)}
table{width:100%;border-collapse:collapse;font-size:var(--text-sm)}
th,td{padding:8px 6px;border-bottom:1px solid var(--color-border);text-align:left;vertical-align:top}
th{color:var(--color-text-muted);font-weight:600;font-size:var(--text-xs)}
.table-wrap{overflow-x:auto}
code{font-size:12px;word-break:break-all}

/* Completeness ring */
.ring{position:relative;display:grid;place-items:center;width:128px;height:128px;flex:none}
.ring svg{position:absolute;inset:0;filter:drop-shadow(0 8px 14px rgba(30,42,36,.18))}
.ring .center{position:relative;display:grid;justify-items:center;line-height:1.1}
.ring .center b{font:700 30px/1 var(--font-display);letter-spacing:-.03em}
.ring .center small{color:var(--color-text-muted);font-size:var(--text-xs)}
.status-row{display:flex;align-items:center;gap:var(--space-5)}

/* Charts */
.chart{width:100%;height:auto;overflow:visible}
.chart text{font:11px var(--font-sans);fill:var(--color-text-muted)}
.chart .gap{fill:none;stroke:var(--color-border-strong);stroke-dasharray:4 4}.chart .val{fill:var(--color-text);font-weight:600}
.chart .grid-line{stroke:var(--color-border);stroke-width:1}
.chart[tabindex]{touch-action:pan-y pinch-zoom;cursor:crosshair}.chart[tabindex]:focus-visible{outline:2px solid var(--color-brand-ink);outline-offset:4px;border-radius:4px}
.chart .hit{stroke:var(--color-text);stroke-width:2.4}.chart .day-hit.hit{fill:var(--band-strong)}
.chart-readout{min-height:1.4em;margin:6px 0 0;font-size:var(--text-sm);color:var(--color-text);font-variant-numeric:tabular-nums}
.chart-meta{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;color:var(--color-text-muted);font-size:var(--text-xs)}
.chart-meta i{display:inline-block;width:10px;height:10px;margin-right:4px;border-radius:2px;vertical-align:-1px}
.legend-band{background:var(--band);border:1px dashed var(--color-border-strong)}
.range-tabs{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface-muted)}
.range-tabs a{padding:4px 12px;border-radius:6px;color:var(--color-text-secondary);font-size:var(--text-sm);font-weight:600;text-decoration:none}
.range-tabs a[aria-current=true]{background:var(--color-surface);color:var(--color-text);box-shadow:var(--shadow-xs)}

/* Staged report */
.stage-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.stage-tabs a{display:grid;gap:2px;min-height:44px;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-lg);background:var(--color-surface);color:var(--color-text);text-decoration:none}
.stage-tabs strong{font-weight:600}.stage-tabs small{color:var(--color-text-muted);font-size:var(--text-xs)}
.stage-tabs a[aria-current=true]{border-color:var(--color-brand-ink);background:var(--color-brand-soft)}
.stage-tabs a[aria-current=true] small{color:var(--color-text-secondary)}
.board.solo{grid-template-columns:minmax(0,1fr)}
.board .next{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;margin-top:14px;padding-top:14px;border-top:1px solid var(--color-text-secondary)}
.board .next strong{display:block}.board .next span{opacity:.78;font-size:var(--text-sm)}
.metric-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.metric-head h3{display:flex;align-items:center;gap:6px}.metric-head h3 .icon{color:var(--accent)}
.metric-value{font:600 var(--text-2xl)/1.1 var(--font-display);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.metric-value small{margin-left:4px;color:var(--color-text-muted);font:500 var(--text-sm) var(--font-sans)}
.metric-value.none{color:var(--color-text-muted);font-size:var(--text-lg)}
.metric-card{display:grid;gap:10px;align-content:start}
.metric-card .reading{font-size:var(--text-sm);color:var(--color-text-secondary)}

/* Save feedback */
.save-state{margin-left:6px;color:var(--color-success);font-weight:600}
.save-state.error{color:var(--color-danger)}

/* Notices */
.notice{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;padding:14px 16px;border:1px solid var(--color-border);border-radius:var(--radius-lg);background:var(--color-surface)}
.notice.danger{border-color:var(--color-danger-border);background:var(--color-danger-soft);color:var(--color-danger)}
.notice.info{border-color:var(--notice-info-border);background:var(--color-info-soft)}
.notice.success{border-color:var(--notice-success-border);background:var(--color-success-soft)}
.empty{padding:28px 16px;border:1px dashed var(--color-border-strong);border-radius:var(--radius-lg);color:var(--color-text-muted);text-align:center;font-size:var(--text-sm)}

/* Motion */
@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.content>*{animation:rise .45s var(--ease) both}
.content>*:nth-child(2){animation-delay:.04s}.content>*:nth-child(3){animation-delay:.08s}.content>*:nth-child(4){animation-delay:.12s}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.board{transform:none}}

/* Phones */
@media (max-width:900px){
  .grid.split,.grid.three{grid-template-columns:1fr}
  .board{grid-template-columns:1fr;padding:22px}
  .stack{min-height:200px}
}
@media (max-width:760px){
  .sidebar{display:none}
  .stage{margin-left:0;padding-bottom:calc(var(--mobile-nav-h) + env(safe-area-inset-bottom))}
  .topbar{padding:10px 16px}
  .topbar h1{font-size:var(--text-lg)}
  .mobile-brand{display:inline-grid}
  .content{padding:16px 16px 40px;gap:var(--space-4)}
  .grid.two,.form-grid{grid-template-columns:1fr}
  .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tile{padding:12px}.tile .value{font-size:var(--text-xl)}
  .card{padding:16px;border-radius:16px}
  .board-wrap::after{display:none}
  .stack-scene{width:140px;height:140px}
  .mobile-nav{position:fixed;inset:auto 0 0 0;z-index:30;display:grid;grid-template-columns:repeat(5,1fr);height:calc(var(--mobile-nav-h) + env(safe-area-inset-bottom));
    padding-bottom:env(safe-area-inset-bottom);border-top:1px solid var(--color-border);background:var(--glass-strong);backdrop-filter:blur(14px)}
  .mobile-nav a{display:grid;place-items:center;align-content:center;gap:2px;color:var(--color-text-muted);font-size:11px;font-weight:600;text-decoration:none}
  .mobile-nav a[aria-current=page]{color:var(--color-brand-ink)}
  .mobile-nav a[aria-current=page] .icon{padding:3px 12px;border-radius:999px;background:var(--color-brand-soft);box-sizing:content-box}
  .status-row{flex-direction:column;align-items:flex-start}
  .board .next{grid-template-columns:1fr}
  .chart text{font-size:19px}.chart.wide text{font-size:32px}
  /* DESIGN.md rev 3: no decorative plates on phones; status is one compact row so today's focus and the
     check-in reach the first screen. */
  .stack{min-height:0;justify-items:stretch}
  .stack-scene{display:none}
  .stack-legend{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:none;margin-top:0}
  .stack-legend li{grid-template-columns:10px minmax(0,1fr);align-content:start;row-gap:2px;padding:8px 10px;border-radius:var(--radius-lg);background:rgba(255,255,255,.06)}
  .stack-legend b{grid-column:1/-1;font-size:var(--text-sm);line-height:1.3}.stack-legend b small{display:block}
  .focus-list{margin-top:14px}
  /* Tap targets: 44px for icon buttons, rows and choices; 36px for small buttons and chips. */
  .btn.sm,.chip,.range-tabs a{min-height:36px}
  .range-tabs a{display:inline-flex;align-items:center}
  .btn.icon-only{width:44px;min-height:44px}
  .scale span{min-width:48px;height:44px}
  .mobile-brand{display:inline-grid;place-items:center;min-width:44px;min-height:44px}
  html[data-keyboard] .mobile-nav{display:none}
  html[data-keyboard] .stage{padding-bottom:0}
}
/* Connect wizard */
.connect-banner{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;padding:14px 16px;border-radius:var(--radius-lg);background:var(--color-brand);color:#fff;text-decoration:none;box-shadow:var(--shadow-card)}
.connect-banner .icon:first-child{color:var(--color-accent)}
.connect-banner strong{display:block}.connect-banner span span{display:block;opacity:.78;font-size:var(--text-sm)}
.connect-banner.warn{background:var(--color-warning-soft);color:var(--color-text);border:1px solid var(--color-border)}.connect-banner.warn .icon:first-child{color:var(--color-warning)}
.csteps{list-style:none;margin:0;padding:0;display:grid}
.cstep{display:grid;grid-template-columns:32px minmax(0,1fr);gap:14px;padding:16px 0;border-top:1px solid var(--color-border)}
.cstep:first-child{border-top:0;padding-top:0}
.cstep-n{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--color-surface-muted);color:var(--color-text-secondary);font-weight:700;font-family:var(--font-display)}
.cstep.now .cstep-n{background:var(--color-accent);color:var(--color-brand)}
.cstep.done .cstep-n{background:var(--color-success-soft);color:var(--color-success)}
.cstep-body{display:grid;gap:8px;min-width:0}.cstep-body h3{margin:4px 0 0;font-size:var(--text-md,16px)}.cstep-body p{margin:0}
.cstep.done .cstep-body h3{color:var(--color-text-secondary)}
ol.plain,ul.plain{margin:0;padding-left:20px;display:grid;gap:6px}
.hae-link{min-height:48px;white-space:normal;text-align:center}
.qr-desktop{display:none}
@media (min-width:761px){.qr-desktop{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:center;padding:14px;border:1px dashed var(--color-border-strong);border-radius:var(--radius-lg);background:var(--color-surface)}}
.qr-box{width:240px;height:240px;background:#fff;border-radius:10px;padding:4px}.qr-svg{width:100%;height:100%;display:block}
.first-data{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:start;padding:14px 16px;border-radius:var(--radius-lg);border:1px solid var(--color-border);background:var(--color-surface-muted)}
.first-data strong{display:block}.first-data span{color:var(--color-text-secondary);font-size:var(--text-sm)}
.first-data.ok{background:var(--color-success-soft);border-color:#b4dac3}.first-data.bad{background:var(--color-danger-soft);border-color:var(--color-danger-border)}
.pulse-dot{width:12px;height:12px;margin-top:5px;border-radius:50%;background:var(--color-info);animation:pulse 1.4s ease-in-out infinite}
.ok-dot,.bad-dot{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;color:#fff;font-weight:700;font-size:13px;background:var(--color-success)}.bad-dot{background:var(--color-danger)}
@keyframes pulse{0%,100%{opacity:.35;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.pulse-dot{animation:none}}
ul.got{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0;padding:0;list-style:none}ul.got li{padding:2px 8px;border-radius:var(--radius-full);background:#fff;font-size:var(--text-xs)}
details.trouble,details.more-links{border:1px solid var(--color-border);border-radius:var(--radius-lg);background:var(--color-surface);padding:12px 16px}
details.more-links{background:var(--color-surface-muted)}
details summary{cursor:pointer;font-weight:600;display:flex;align-items:center;gap:8px}
details.trouble ol{margin:10px 0 0;padding-left:20px;display:grid;gap:6px}details.trouble .field{margin-top:8px}
.chart.wide text{font-size:13px}
@media (max-width:760px){.chart.wide text{font-size:32px}}
/* 有新版本，点击刷新: top of the screen, clear of the bottom nav; hidden while a text box has focus. */
.update-bar{position:fixed;z-index:60;left:50%;top:calc(env(safe-area-inset-top) + 10px);transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);
  display:flex;align-items:center;gap:8px;padding:6px 6px 6px 14px;border:1px solid var(--color-border-strong);border-radius:var(--radius-full);
  background:var(--color-surface);box-shadow:var(--shadow-lift);font-size:var(--text-sm);color:var(--color-text)}
.update-bar[hidden]{display:none}
.update-bar .btn{min-height:36px;padding:0 12px;font-size:var(--text-sm)}
.update-bar .btn.ghost{background:transparent;color:var(--color-text-secondary)}
/* Dark theme details that tokens alone don't cover (kept last so they win). */
@media (prefers-color-scheme:dark){
  .btn.primary{box-shadow:0 0 0 1px var(--color-brand-border)}
}
`;

/**
 * Progressive enhancement only; every form still works without it.
 * - [data-autosave]: a tap on a [data-autosave-field] choice saves that one field at once and says so.
 * - The bottom nav steps aside while the on-screen keyboard is up (DESIGN.md › Phone stability).
 */
export const SHELL_JS = String.raw`(()=>{
  // The last item of the day's list was just done: ask the server for what comes next
  // (e.g. intensity logged -> readiness), instead of guessing on the client.
  const refreshFocus=async(list)=>{
    const lede=document.querySelector(".focus-lede");
    try{
      const r=await fetch(location.pathname,{credentials:"same-origin"});if(!r.ok)throw 0;
      const fresh=new DOMParser().parseFromString(await r.text(),"text/html").querySelector(".focus-list");
      if(fresh&&fresh.children.length){list.innerHTML=fresh.innerHTML;return;}
    }catch{}
    list.hidden=true;if(lede)lede.hidden=true;
  };
for(const f of document.querySelectorAll("form[data-autosave]")){
  const out=f.querySelector("[data-save-state]");
  let queue=Promise.resolve();let latest=0;let stalled=false;const failed=new Set();
  const say=(text,error)=>{if(out){out.classList.toggle("error",Boolean(error));out.textContent=text;}};
  f.addEventListener("change",(e)=>{
    const t=e.target;
    if(stalled||!(t instanceof HTMLInputElement)||!t.closest("[data-autosave-field]"))return;
    const body=new URLSearchParams({local_date:f.elements.local_date.value,[t.name]:t.value});
    const id=++latest;say("保存中…");
    // One save at a time, in tap order, so the last tap is the value that is stored. A field whose save
    // failed stays reported until that field saves; the line only updates when the newest save is done.
    // After a timeout the server may still finish that save, so later taps are not sent on their own
    // (they could arrive first and be overwritten); the 保存 button sends the whole form instead.
    queue=queue.then(async()=>{
      if(stalled)return;
      const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),10000);
      let savedAt="";
      try{
        const r=await fetch(f.action,{method:"POST",body,headers:{accept:"application/json"},credentials:"same-origin",signal:ctrl.signal});
        if(!r.ok)throw new Error(String(r.status));
        savedAt=(await r.json()).savedAt;failed.delete(t.name);
        for(const done of document.querySelectorAll('[data-done-by="'+t.name+'"]')){const list=done.parentElement;done.remove();if(list&&!list.children.length)refreshFocus(list);}
      }catch(err){
        if(ctrl.signal.aborted){stalled=true;say("网络较慢，不确定是否已保存，请点下面的「保存」",true);return;}
        failed.add(t.name);
      }finally{clearTimeout(timer);}
      if(id!==latest)return;
      if(failed.size)say("有一项没保存上，请点下面的「保存」",true);else say("已保存 "+savedAt);
    });
  });
}
// 有新版本，点击刷新: a home-screen app resumes the page it last showed, built by the old deploy. When the page comes
// back into view (at most once a minute, and every 10 minutes while in view), the same address is fetched again and
// its /assets/app-<hash> files compared with this page's. Never reloads by itself: the bar waits while a text box has
// focus, and a tap asks again when typed text would be lost.
(()=>{
  const files=(list)=>[...new Set(list)].sort().join(" ");
  const mine=files([...document.querySelectorAll('script[src^="/assets/"],link[href^="/assets/"]')].map((e)=>e.getAttribute("src")||e.getAttribute("href")));
  if(!mine)return;
  const editing=()=>{const a=document.activeElement;return a instanceof HTMLElement&&(a.isContentEditable||a.matches("textarea,input:is(:not([type]),[type=text],[type=number],[type=search],[type=email],[type=tel],[type=url],[type=password])"));};
  // Changed from what the server sent (defaultValue); contenteditable text counts when not empty.
  const unsaved=()=>[...document.querySelectorAll("textarea,input:is(:not([type]),[type=text],[type=number],[type=email],[type=tel],[type=url]),[contenteditable=true],[contenteditable='']")]
    .some((e)=>e.offsetParent!==null&&("value" in e?!e.readOnly&&!e.disabled&&e.value.trim()!==""&&e.value!==e.defaultValue:(e.textContent||"").trim()!==""));
  let found=false,last=0,bar=null,snooze=0,blurTimer=0;
  const render=()=>{
    // Hidden while typing; back with a fresh question, since the text may have changed.
    if(!found||editing()){if(bar){bar.hidden=true;resetText();}return;}
    if(!bar){
      bar=document.createElement("div");bar.className="update-bar";bar.setAttribute("role","status");
      bar.innerHTML='<span class="update-text">有新版本</span><button type="button" class="btn primary" data-go>点击刷新</button><button type="button" class="btn ghost" data-later>稍后</button>';
      bar.addEventListener("click",(e)=>{
        const b=e.target.closest("button");if(!b)return;
        if(b.hasAttribute("data-later")){found=false;snooze=Date.now()+30*60000;bar.hidden=true;resetText();return;}
        if(b.hasAttribute("data-sure")||!unsaved()){location.reload();return;}
        bar.querySelector(".update-text").textContent="页面上还有没保存的文字，刷新会清掉";
        b.textContent="仍然刷新";b.setAttribute("data-sure","");
        bar.querySelector("[data-later]").textContent="先不刷新";
      });
      document.body.append(bar);
    }
    bar.hidden=false;
  };
  const resetText=()=>{if(!bar)return;bar.querySelector(".update-text").textContent="有新版本";const g=bar.querySelector("[data-go]");g.textContent="点击刷新";g.removeAttribute("data-sure");bar.querySelector("[data-later]").textContent="稍后";};
  const check=async()=>{
    if(found||document.visibilityState!=="visible"||!navigator.onLine||Date.now()-last<60000||Date.now()<snooze)return;
    last=Date.now();
    try{
      const page=location.pathname+location.search;
      const r=await fetch(page,{cache:"no-store",credentials:"same-origin",headers:{accept:"text/html"}});
      // A redirect (signed out) lands on another page: not a new version.
      if(!r.ok||r.redirected||!(r.headers.get("content-type")||"").includes("text/html"))return;
      const theirs=files([...(await r.text()).matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m)=>m[1]));
      if(theirs&&theirs!==mine){found=true;render();}
    }catch{}
  };
  const onShow=()=>{void check();};
  document.addEventListener("visibilitychange",onShow);window.addEventListener("focus",onShow);window.addEventListener("online",onShow);
  setInterval(onShow,600000);
  document.addEventListener("focusin",render);
  document.addEventListener("focusout",()=>{clearTimeout(blurTimer);blurTimer=setTimeout(render,0);});
})();
// Back/forward cache restores an old page (old banner, old save line): load it fresh instead.
window.addEventListener("pageshow",(e)=>{if(e.persisted)location.reload();});
const url=new URL(location.href);
if(url.searchParams.has("saved")||url.searchParams.has("deleted")){url.searchParams.delete("saved");url.searchParams.delete("deleted");history.replaceState(null,"",url.pathname+url.search+url.hash);}
const vv=window.visualViewport;
if(vv){
  const root=document.documentElement;
  const typing=()=>{const a=document.activeElement;return a instanceof HTMLElement&&a.matches("input:is(:not([type]),[type=text],[type=number],[type=search],[type=email],[type=tel],[type=url],[type=password]),textarea");};
  const on=()=>{root.toggleAttribute("data-keyboard",typing()&&Math.abs(vv.scale-1)<0.01&&window.innerHeight-vv.height>150);};
  vv.addEventListener("resize",on);document.addEventListener("focusin",on);document.addEventListener("focusout",()=>setTimeout(on,100));on();
}
  // Charts: phones have no hover, so tap or drag shows the nearest day; arrow keys do the same.
  for(const svg of document.querySelectorAll("svg.chart[tabindex]")){
    const marks=[...svg.querySelectorAll("[data-x]")];if(!marks.length)continue;
    const xs=[...new Set(marks.map((m)=>+m.dataset.x))].sort((a,b)=>a-b);
    const out=document.createElement("p");out.className="chart-readout";out.setAttribute("aria-live","polite");
    out.textContent="点按或拖动图表查看某一天";svg.after(out);
    let at=-1;const hint=out.textContent;
    const clear=()=>{at=-1;out.textContent=hint;for(const m of svg.querySelectorAll(".hit"))m.classList.remove("hit");};
    const show=(i)=>{
      at=Math.max(0,Math.min(xs.length-1,i));const x=xs[at];
      const day=marks.filter((m)=>+m.dataset.x===x);
      for(const m of svg.querySelectorAll(".hit"))m.classList.remove("hit");
      for(const m of day)m.classList.add("hit");
      out.textContent=day[0].dataset.d.slice(5)+"　"+[...new Set(day.map((m)=>m.dataset.t))].join("，");
    };
    const pick=(e)=>{
      const ctm=svg.getScreenCTM();if(!ctm)return;
      const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(ctm.inverse()).x;
      let best=0;for(let i=1;i<xs.length;i++)if(Math.abs(xs[i]-x)<Math.abs(xs[best]-x))best=i;
      show(best);
    };
    svg.addEventListener("pointerdown",pick);
    svg.addEventListener("pointermove",(e)=>{if(e.pointerType==="mouse"||e.buttons)pick(e);});
    svg.addEventListener("pointerleave",(e)=>{if(e.pointerType==="mouse"&&!svg.matches(":focus-visible"))clear();});
    svg.addEventListener("blur",clear);
    svg.addEventListener("keydown",(e)=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();show(at<0?xs.length-1:at+(e.key==="ArrowRight"?1:-1));}
    });
  }
})();`;

/** FNV-1a, enough to give each build of the stylesheet/script its own URL. */
function fingerprint(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, "0");
}
/**
 * The stylesheet and shell script are served once and cached for a year (the URL changes when they
 * change), instead of ~8 KB (gzip) inline in every page. See brand-routes.ts.
 */
export const ASSETS = {
  css: { path: `/assets/app-${fingerprint(CSS)}.css`, body: CSS, type: "text/css; charset=utf-8" },
  js: { path: `/assets/app-${fingerprint(SHELL_JS)}.js`, body: SHELL_JS, type: "text/javascript; charset=utf-8" },
} as const;

type NavItem = { href: string; label: string; icon: IconName };
const NAV: NavItem[] = [
  { href: "/", label: "今天", icon: "today" },
  { href: "/log", label: "记录", icon: "plus" },
  { href: "/trends", label: "趋势", icon: "chart" },
  { href: "/report", label: "报告", icon: "sparkles" },
  { href: "/data", label: "数据", icon: "layers" },
];
const NAV_MORE: NavItem[] = [
  { href: "/insights", label: "洞察细节", icon: "info" },
  { href: "/profile", label: "档案与目标", icon: "user" },
  { href: "/import", label: "导入历史", icon: "upload" },
  { href: "/connect", label: "连接 Apple Health", icon: "phone" },
  { href: "/privacy", label: "导出与删除", icon: "shield" },
];

/** Coach Health mark: the same tile as the home-screen icon, so the app and the icon match. */
export function brandMark(size = 32) {
  return `<span class="brand-mark" style="width:${size}px;height:${size}px" aria-hidden="true">${logoSvg({ radius: TILE_RADIUS }).replace("<svg ", '<svg width="100%" height="100%" ')}</span>`;
}

export interface PageOptions { path: string; subtitle?: string; actions?: string }

export function page(title: string, body: string, opts: PageOptions = { path: "" }): string {
  const current = (href: string) => (href === "/" ? opts.path === "/" : opts.path.startsWith(href)) ? ' aria-current="page"' : "";
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f3f1e7" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#121915" media="(prefers-color-scheme: dark)"><title>${esc(title)} · Coach Health</title>
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${BRAND.shortName}"><meta name="application-name" content="${BRAND.shortName}">
<meta name="apple-mobile-web-app-status-bar-style" content="default"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="${ASSETS.css.path}"><script src="${ASSETS.js.path}" defer></script></head><body>
<aside class="sidebar" aria-label="主导航">
  <a class="brand-lockup" href="/">${brandMark()}<div><strong>Coach Health</strong><small>by Coachchalk</small></div></a>
  <nav class="nav">${NAV.map((n) => `<a href="${n.href}"${current(n.href)}>${icon(n.icon, 18)}${n.label}</a>`).join("")}
  <div class="nav-label">设置</div>${NAV_MORE.map((n) => `<a href="${n.href}"${current(n.href)}>${icon(n.icon, 18)}${n.label}</a>`).join("")}</nav>
  <div class="sidebar-foot">${icon("shield", 14)} 健康数据只属于你。默认不与任何人共享。<br><a href="https://coachchalk.com">打开 Coachchalk ↗</a></div>
</aside>
<div class="stage">
<header class="topbar"><div class="title">${opts.subtitle ? `<small>${esc(opts.subtitle)}</small>` : ""}<h1>${esc(title)}</h1></div>
<div class="actions">${opts.actions ?? ""}<a class="mobile-brand" href="/profile" aria-label="档案与设置">${brandMark(30)}</a></div></header>
<main class="content" id="main">${body}</main>
</div>
<nav class="mobile-nav" aria-label="主导航">${NAV.map((n) => `<a href="${n.href}"${current(n.href)}>${icon(n.icon, 20)}${n.label}</a>`).join("")}</nav>
</body></html>`;
}
