// DESIGN.md › Review Checklist item 1 as a test: tokens only, and every variable used is defined.
// Existing hard-coded colours are counted per file in
// tests/design-tokens-allowlist.json; a count may only go down, and the test asks to lower it when it does.
import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIRS = ["src"];
// Colours: #rgb, #rgba, #rrggbb, #rrggbbaa and rgb()/rgba()/hsl()/hsla() literals. Not counted:
// token definitions (`--name: value`, the place colours belong), comments, HTML entities (&#847;)
// and in-page links (href="#faq").
const COLOUR = /(?<![&\w])(?<!href=["'])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])|\b(?:rgba?|hsla?)\(\s*\d/g;
const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1").replace(/<!--[\s\S]*?-->/g, "");
const stripTokenDefinitions = (text: string) => text.replace(/(^|[\s{;("'`])--[\w-]+["'`]?\s*:[^;}\n]*/g, "$1");
const countColours = (text: string) => (stripTokenDefinitions(stripComments(text)).match(COLOUR) ?? []).length;
const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (name === "node_modules" || name === "dist") return [];
  return statSync(path).isDirectory() ? walk(path) : /\.(css|tsx?|jsx?|html)$/.test(name) ? [path] : [];
});
const files = DIRS.flatMap((dir) => walk(join(ROOT, dir)));
const rel = (file: string) => relative(ROOT, file).split("\\").join("/");
const allow: Record<string, number> = JSON.parse(readFileSync(join(ROOT, "tests/design-tokens-allowlist.json"), "utf8"));

test("no new hard-coded colours: use DESIGN.md tokens (var(--color-*))", () => {
  const over: string[] = [];
  const lower: string[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const name = rel(file);
    const count = countColours(readFileSync(file, "utf8"));
    const allowed = allow[name] ?? 0;
    if (count) seen.add(name);
    if (count > allowed) over.push(`${name}: ${count} (allowed ${allowed})`);
    if (count < allowed) lower.push(`${name}: now ${count}, lower the allowlist from ${allowed}`);
  }
  for (const name of Object.keys(allow)) if (!seen.has(name) && !lower.some((line) => line.startsWith(`${name}:`))) lower.push(`${name}: no colours left, remove it from the allowlist`);
  assert.deepEqual(over, [], "New hard-coded colours. Use a token from DESIGN.md; a colour it lacks goes into DESIGN.md first (Iteration Guide). Only email HTML or a brand drawing may raise the count, with the reason in the PR.");
  assert.deepEqual(lower, [], "Fewer hard-coded colours than allowed: lower tests/design-tokens-allowlist.json so they cannot come back.");
});

test("every var(--x) without a fallback is defined somewhere", () => {
  const defined = new Set<string>();
  const used = new Map<string, string>();
  for (const file of files) {
    const text = stripComments(readFileSync(file, "utf8"));
    for (const match of text.matchAll(/(?:^|[\s{;("'`])(--[\w-]+)["'`]?\s*:/gm)) defined.add(match[1]!);
    for (const match of text.matchAll(/setProperty\(\s*["'`](--[\w-]+)/g)) defined.add(match[1]!);
    for (const match of text.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)) if (!used.has(match[1]!)) used.set(match[1]!, rel(file));
  }
  const missing = [...used].filter(([name]) => !defined.has(name)).map(([name, file]) => `${name} (${file})`);
  assert.deepEqual(missing, [], "An undefined CSS variable silently falls back and breaks the page (DESIGN.md review checklist item 1).");
});
