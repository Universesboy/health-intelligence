// Copied from Coachchalk (lib/access-jwt.ts) so both apps verify Access tokens the same way. Differences:
// malformed tokens and unreachable signing keys return null (not signed in) instead of throwing, and an
// unknown kid refetches the keys at most every 10 s.
// Cloudflare Access application token verification. Pure Web Crypto, no framework imports.

type Jwk = JsonWebKey & { kid?: string };
let jwksCache: { url: string; keys: Jwk[]; fetchedAt: number } | null = null;
const lastAttempt = new Map<string, number>(); // per certs URL: any fetch, successful or not (limits refetches for unknown kids)

function base64UrlBytes(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function base64UrlJson<T>(value: string): T {
  return JSON.parse(new TextDecoder().decode(base64UrlBytes(value))) as T;
}

async function accessKeys(teamDomain: string, forceRefresh = false) {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  if (!forceRefresh && jwksCache?.url === url && Date.now() - jwksCache.fetchedAt < 60 * 60_000) return jwksCache.keys;
  lastAttempt.set(url, Date.now());
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error("Cloudflare Access signing keys are unavailable.");
  const body = (await response.json()) as { keys?: Jwk[] };
  jwksCache = { url, keys: body.keys ?? [], fetchedAt: Date.now() };
  return jwksCache.keys;
}

/** Verifies the Cloudflare Access application token (RS256) before trusting any identity claim. */
export async function verifyAccessJwt(token: string, teamDomain: string, audience: string, now = Date.now()) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [encodedHeader = "", encodedPayload = "", encodedSignature = ""] = parts;
  // A malformed token (bad base64 or JSON) is "not signed in", not a server error.
  let header: { alg?: string; kid?: string };
  try { header = base64UrlJson(encodedHeader); } catch { return null; }
  if (!header || typeof header !== "object" || header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) return null;
  let key: Jwk | undefined;
  try {
    key = (await accessKeys(teamDomain)).find((candidate) => candidate.kid === header.kid);
    // Refetch for an unknown kid (key rotation), at most every 10 s so made-up kids can't force a fetch per request.
    if (!key && Date.now() - (lastAttempt.get(`https://${teamDomain}/cdn-cgi/access/certs`) ?? 0) > 10_000) key = (await accessKeys(teamDomain, true)).find((candidate) => candidate.kid === header.kid);
  } catch { return null; } // signing keys unreachable: treat as not signed in rather than a 500
  if (!key) return null;
  const cryptoKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  let signature: Uint8Array;
  try { signature = base64UrlBytes(encodedSignature); } catch { return null; }
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signature,
    new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`),
  );
  if (!valid) return null;
  let claims: { aud?: string | string[]; exp?: number; nbf?: number; iss?: string; sub?: string; email?: string };
  try { claims = base64UrlJson(encodedPayload); } catch { return null; }
  if (!claims || typeof claims !== "object") return null;
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(audience)) return null;
  if (claims.iss !== `https://${teamDomain}`) return null;
  const seconds = Math.floor(now / 1000);
  if (typeof claims.exp !== "number" || claims.exp < seconds) return null;
  if (claims.nbf !== undefined && (typeof claims.nbf !== "number" || claims.nbf > seconds + 60)) return null;
  if (typeof claims.sub !== "string" || !claims.sub || typeof claims.email !== "string" || !claims.email) return null;
  return { userId: claims.sub, email: claims.email.toLowerCase() };
}
