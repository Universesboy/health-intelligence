// Cross-site form protection for every browser write. Hono's csrf() accepts a request whose Origin
// or Sec-Fetch-Site says same-origin. Old browsers that send neither on a same-origin form are let
// through on a matching Referer, the same rule as the /privacy sharing switch (src/web/sharing.ts).
import type { MiddlewareHandler } from "hono";
import { csrf } from "hono/csrf";

const check = csrf();

export const sameOriginWrites: MiddlewareHandler = async (c, next) => {
  if (!c.req.header("origin") && !c.req.header("sec-fetch-site")) {
    const referer = c.req.header("referer");
    try {
      if (referer && new URL(referer).origin === new URL(c.req.url).origin) return next();
    } catch { /* malformed Referer: fall through to the strict check */ }
  }
  return check(c, next);
};
