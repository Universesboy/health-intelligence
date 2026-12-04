// Stand-in for the "cloudflare:workers" module under vitest (Node has no such module).
export class WorkerEntrypoint<E = unknown> {
  constructor(protected ctx: unknown, protected env: E) {}
}
