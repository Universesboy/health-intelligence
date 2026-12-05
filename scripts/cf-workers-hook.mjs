// Node has no "cloudflare:workers" module; point it at the same stand-in vitest uses, so
// `npm run preview` can load src/index.ts (which exports a WorkerEntrypoint).
import { register } from "node:module";

const stub = new URL("../tests/helpers/cloudflare-workers.ts", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(
  `export async function resolve(s, c, next) { return next(s === "cloudflare:workers" ? ${JSON.stringify(stub)} : s, c); }`,
)}`);
