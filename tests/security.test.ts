import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import { memoryD1 } from "./helpers/d1";
import { seed } from "./helpers/seed";
import { recomputeAll } from "../src/jobs/derived";
import { localDate } from "../src/lib/time";
import { coachchalkStatus, parseSnapshot } from "../src/web/pages";
import { hoursBetweenClock } from "../src/lib/stats";
import type { Env } from "../src/env";

const tz = "America/Vancouver";
const today = localDate(new Date(), tz);
const { raw, d1 } = memoryD1();
const env = { DB: d1, LOCAL_TIME_ZONE: tz, AUTH_MODE: "dev-insecure", RAW_ENCRYPTION_KEY: "0".repeat(64) } as unknown as Env;
const ctx = { waitUntil: (p: Promise<unknown>) => { void p; }, passThroughOnException() {} } as unknown as ExecutionContext;
const count = (table: string) => (raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const postDelete = (headers: Record<string, string>) => app.fetch(new Request("http://localhost/delete", {
  method: "POST", body: new URLSearchParams({ scope: "all", confirm: "DELETE" }),
  headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
}), env, ctx);

beforeAll(async () => { seed(raw, today); await recomputeAll(d1, today, new Date().toISOString(), 90); });

describe("cross-site form posts are refused", () => {
  it("another site cannot delete everything", async () => {
    const before = count("daily_checkins");
    expect(before).toBeGreaterThan(0);
    expect((await postDelete({ origin: "https://evil.example" })).status).toBe(403);
    expect((await postDelete({ "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await postDelete({ referer: "https://evil.example/x" })).status).toBe(403);
    expect((await postDelete({})).status).toBe(403); // no Origin, no Sec-Fetch-Site, no Referer
    expect(count("daily_checkins")).toBe(before);
  });
  it("own forms still work (Origin, Sec-Fetch-Site, or Referer on old browsers)", async () => {
    const quick = (headers: Record<string, string>) => app.fetch(new Request("http://localhost/checkin/quick", {
      method: "POST", body: new URLSearchParams({ readiness: "4" }), headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
    }), env, ctx);
    expect((await quick({ origin: "http://localhost" })).status).toBe(303);
    expect((await quick({ "sec-fetch-site": "same-origin" })).status).toBe(303);
    expect((await quick({ referer: "http://localhost/" })).status).toBe(303);
  });
  it("Health Auto Export uploads are not affected (bearer token, no Origin)", async () => {
    const res = await app.fetch(new Request("http://localhost/ingest/hae", { method: "POST", body: "{}", headers: { "content-type": "text/plain" } }), env, ctx);
    expect(res.status).toBe(401); // reaches the token check, not the CSRF check
  });
  it("pages carry security headers and cannot be framed by other sites", async () => {
    const res = await app.fetch(new Request("http://localhost/"), env, ctx);
    expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("same-origin");
  });
});

describe("derived layer", () => {
  it("concurrent recomputes do not collide and give the same result as one", async () => {
    const now = new Date().toISOString();
    await recomputeAll(d1, today, now, 30);
    const once = raw.prepare("SELECT local_date, metric, value FROM daily_metrics ORDER BY local_date, metric").all();
    await Promise.all([recomputeAll(d1, today, now, 30), recomputeAll(d1, today, now, 30), recomputeAll(d1, today, now, 30)]);
    expect(raw.prepare("SELECT local_date, metric, value FROM daily_metrics ORDER BY local_date, metric").all()).toEqual(once);
  });
  it("a saved analysis that no longer parses is skipped", () => {
    expect(parseSnapshot("{not json")).toBeNull();
    expect(parseSnapshot('{"focus":1}')).toBeNull();
    expect(parseSnapshot('{"focus":[],"changes":[]}')).toEqual({ focus: [], changes: [] });
    const good = { key: "k", tone: "good", title: "ok", detail: "d", confidence: "high", area: "sleep" };
    const newArea = { ...good, area: "mental" };
    const odd = { ...good, tone: "constructor" };
    expect(parseSnapshot(JSON.stringify({ focus: [null, good, newArea, odd, { title: "no detail" }], changes: [3] }))).toEqual({ focus: [good, newArea], changes: [] });
  });
  it("/data still opens after a failed hourly run (detail is an error name, not JSON)", async () => {
    expect(coachchalkStatus("TypeError")).toBeUndefined();
    expect(coachchalkStatus('{"coachchalk":"ok"}')).toBe("ok");
    raw.prepare("INSERT OR REPLACE INTO job_runs (job, run_key, status, detail, ran_at) VALUES ('hourly', '2999-01-01T00', 'failed', 'TypeError', '2999-01-01T00:00:00Z')").run();
    expect((await app.fetch(new Request("http://localhost/data"), env, ctx)).status).toBe(200);
  });
  it("a stated duration still counts when clock fields are empty strings", async () => {
    const d = localDate(new Date(Date.now() - 9 * 86_400_000), tz);
    raw.prepare("INSERT OR REPLACE INTO daily_checkins (local_date, bedtime_local, waketime_local, sleep_hours_self, entry_method, updated_at) VALUES (?, '', '', 7.5, 'quick', 'x')").run(d);
    await recomputeAll(d1, today, new Date().toISOString(), 10);
    expect(raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'sleep_hours_self' AND local_date = ?").get(d)).toEqual({ value: 7.5 });
  });
  it("self-reported sleep from clock times matches hoursBetweenClock, across midnight", async () => {
    const day = (n: number) => localDate(new Date(Date.now() - n * 86_400_000), tz);
    const cases: [string, string][] = [["23:30", "07:00"], ["00:45", "06:15"], ["22:10", "05:55"], ["07:00", "07:00"], ["24:00", "07:00"], ["0:30", "7:00"], ["23:61", "07:00"]];
    cases.forEach(([bed, wake], i) => raw.prepare("INSERT OR REPLACE INTO daily_checkins (local_date, bedtime_local, waketime_local, entry_method, updated_at) VALUES (?, ?, ?, 'quick', 'x')").run(day(i + 1), bed, wake));
    await recomputeAll(d1, today, new Date().toISOString(), 10);
    cases.forEach(([bed, wake], i) => {
      const row = raw.prepare("SELECT value FROM daily_metrics WHERE metric = 'sleep_hours_self' AND local_date = ?").get(day(i + 1)) as { value: number } | undefined;
      const h = hoursBetweenClock(bed, wake);
      expect(row?.value ?? null).toBe(h !== null && h > 0 && h <= 16 ? h : null);
    });
  });
  it("one metric in two units on a day does not break the recompute", async () => {
    raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, local_date, source_id, provenance, dedup_key, updated_at)
      VALUES ('u1', 'walking_speed', 4.8, 'km/h', '2000-01-01T00:00:00Z', ?, 'quick', 'manual_measured', 'unit-test-1', 'x'),
             ('u2', 'walking_speed', 1.3, 'm/s', '2000-01-01T01:00:00Z', ?, 'quick', 'manual_measured', 'unit-test-2', 'x')`).run(today, today);
    await expect(recomputeAll(d1, today, new Date().toISOString(), 10)).resolves.toBeUndefined();
    // Only the unit with the most samples that day is used; values are never mixed across units.
    raw.prepare(`INSERT INTO observations (id, metric, value, unit, start_utc, local_date, source_id, provenance, dedup_key, updated_at)
      VALUES ('u3', 'walking_speed', 5.2, 'km/h', '2000-01-01T02:00:00Z', ?, 'quick', 'manual_measured', 'unit-test-3', 'x')`).run(today);
    await recomputeAll(d1, today, new Date().toISOString(), 10);
    const row = raw.prepare("SELECT value, unit FROM daily_metrics WHERE metric = 'walking_speed' AND local_date = ?").get(today) as { value: number; unit: string };
    expect(row.unit).toBe("km/h");
    expect(row.value).toBeCloseTo(5.0, 5);
  });
});

describe("Access token parsing never crashes", () => {
  const b64 = (v: unknown) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
  it("malformed tokens are 'not signed in', not a 500", async () => {
    const { verifyAccessJwt } = await import("../src/lib/access-jwt");
    for (const t of ["a.b.c", `${b64("null")}.e30.x`, `${b64("not json")}.e30.x`, "%%%.%%%.%%%"]) {
      expect(await verifyAccessJwt(t, "team.example", "aud")).toBeNull();
    }
  });
  it("a bad signature or a payload that is not an object returns null", async () => {
    const { verifyAccessJwt } = await import("../src/lib/access-jwt");
    const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1" };
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(JSON.stringify({ keys: [jwk] }))) as typeof fetch;
    try {
      const head = b64({ alg: "RS256", kid: "k1" });
      expect(await verifyAccessJwt(`${head}.${b64({})}.%%%`, "team2.example", "aud")).toBeNull();
      const body = b64("null");
      const sig = Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(`${head}.${body}`))).toString("base64url");
      expect(await verifyAccessJwt(`${head}.${body}.${sig}`, "team2.example", "aud")).toBeNull();
    } finally { globalThis.fetch = realFetch; }
  });
});

describe("Access signing keys", () => {
  it("keys already fetched keep working while the certs endpoint is down", async () => {
    const { verifyAccessJwt } = await import("../src/lib/access-jwt");
    const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k3" };
    const sign = async (claims: object) => {
      const head = b64({ alg: "RS256", kid: "k3" }); const body = b64(claims);
      const sig = Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(`${head}.${body}`))).toString("base64url");
      return `${head}.${body}.${sig}`;
    };
    const now = Date.now();
    const token = await sign({ aud: "aud", iss: "https://team3.example", exp: Math.floor(now / 1000) + 600, sub: "u", email: "A@B.C" });
    const realFetch = globalThis.fetch;
    try {
      globalThis.fetch = (async () => new Response(JSON.stringify({ keys: [jwk] }))) as typeof fetch;
      expect(await verifyAccessJwt(token, "team3.example", "aud", now)).toEqual({ userId: "u", email: "a@b.c" });
      globalThis.fetch = (async () => { throw new Error("down"); }) as typeof fetch;
      const later = await sign({ aud: "aud", iss: "https://team3.example", exp: Math.floor(now / 1000) + 600, sub: "u", email: "a@b.c" });
      expect(await verifyAccessJwt(later, "team3.example", "aud", now)).not.toBeNull();
      const stringExp = await sign({ aud: "aud", iss: "https://team3.example", exp: "never", sub: "u", email: "a@b.c" });
      expect(await verifyAccessJwt(stringExp, "team3.example", "aud", now)).toBeNull();
    } finally { globalThis.fetch = realFetch; }
  });
});

describe("history import size", () => {
  const upload = (bytes: number, headers: Record<string, string> = {}) => {
    const form = new FormData(); form.set("file", new File([new Uint8Array(bytes)], "export.json", { type: "application/json" }));
    const encoded = new Response(form); // what a browser sends: a multipart body with its declared length
    return encoded.arrayBuffer().then((body) => app.fetch(new Request("http://localhost/import", { method: "POST", body,
      headers: { origin: "http://localhost", "content-type": encoded.headers.get("content-type")!, "content-length": String(body.byteLength), ...headers } }), env, ctx));
  };
  it("refuses a file over 10 MB with a message that says how to split it", async () => {
    const res = await upload(10 * 1024 * 1024 + 1);
    expect(res.status).toBe(413);
    expect(await res.text()).toContain("10 MB");
  });
  it("refuses from the declared length before reading the body", async () => {
    const res = await app.fetch(new Request("http://localhost/import", { method: "POST", body: "x",
      headers: { origin: "http://localhost", "content-length": String(60 * 1024 * 1024), "content-type": "multipart/form-data; boundary=x" } }), env, ctx);
    expect(res.status).toBe(413);
  });
  it("an upload without a declared length is refused", async () => {
    const res = await app.fetch(new Request("http://localhost/import", { method: "POST", body: "x", headers: { origin: "http://localhost", "content-type": "multipart/form-data; boundary=x" } }), env, ctx);
    expect(res.status).toBe(411);
  });
  it("a chunked body is cut off as soon as it passes the limit", async () => {
    const { readCapped } = await import("../src/ingest/process");
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({ pull(ctrl) { sent += 1024 * 1024; ctrl.enqueue(new Uint8Array(1024 * 1024)); } });
    expect(await readCapped(stream, 3 * 1024 * 1024)).toBeNull();
    expect(sent).toBeLessThan(6 * 1024 * 1024);
    expect((await readCapped(new Response("abc").body))?.byteLength).toBe(3);
  });
  it("a queued batch accepted under the old 50 MB limit fails cleanly instead of crashing the consumer", async () => {
    const { processBatch } = await import("../src/ingest/process");
    raw.prepare("INSERT INTO ingest_batches (id, source_id, received_at, payload_sha256, bytes, r2_key, status) VALUES ('big1', 'quick', '2026-12-01T00:00:00Z', 'h', 31457280, 'k/big1', 'queued')").run();
    const fake = { ...env, RAW: { head: async () => ({ size: 30 * 1024 * 1024 }), get: async () => { throw new Error("should not read"); } } } as unknown as Env;
    await processBatch(fake, "big1");
    expect(raw.prepare("SELECT status, error FROM ingest_batches WHERE id = 'big1'").get()).toEqual({ status: "failed", error: "too_large" });
  });
  it("the import page states the limit", async () => {
    expect(await (await app.fetch(new Request("http://localhost/import"), env, ctx)).text()).toContain("最多 10 MB");
  });
});
