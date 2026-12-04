// RPC entrypoint other coach apps reach through a Service Binding (EXP-0004). Only Time Pilot is
// expected to bind it (entrypoint "TimePilotRecoveryFeed"); there is no public URL for it.
import { WorkerEntrypoint } from "cloudflare:workers";
import type { Env } from "./env";
import { readRecoveryFeed, type RecoveryRequest } from "./lib/recovery";

export class TimePilotRecoveryFeed extends WorkerEntrypoint<Env> {
  /** One word and one qualitative reason per day; off until the user allows it in /privacy. */
  async dailyStatus(request: RecoveryRequest) {
    return readRecoveryFeed(this.env, request);
  }
}
