// DESIGN.md › Review Checklist item 1 as a test: tokens only, and every variable used is defined.
// Existing hard-coded colours are counted per file in tests/design-tokens-allowlist.json;
// a file may go down, never up.
import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIRS = ["src"];
const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g;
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
  for (const file of files) {
    const count = (readFileSync(file, "utf8").match(HEX) ?? []).length;
    if (count > (allow[rel(file)] ?? 0)) over.push(`${rel(file)}: ${count} (allowed ${allow[rel(file)] ?? 0})`);
  }
  assert.deepEqual(over, [], "New #hex colours. Use a token from DESIGN.md. If one is really needed (email HTML, brand drawing), raise the count in tests/design-tokens-allowlist.json and say why in the PR.");
});

test("every var(--x) without a fallback is defined somewhere", () => {
  const defined = new Set<string>();
  const used = new Map<string, string>();
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/["'\s{;(]?(--[a-zA-Z0-9-]+)["']?\s*[:\]]/g)) defined.add(match[1]!);
    for (const match of text.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*\)/g)) if (!used.has(match[1]!)) used.set(match[1]!, rel(file));
  }
  const missing = [...used].filter(([name]) => !defined.has(name)).map(([name, file]) => `${name} (${file})`);
  assert.deepEqual(missing, [], "An undefined CSS variable silently falls back and breaks the page (DESIGN.md review checklist item 1).");
});
