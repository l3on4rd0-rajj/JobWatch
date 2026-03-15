import cron from "node-cron";

import { env } from "../config/env.js";
import { collectorService } from "../services/collector.service.js";

let scheduledTask: ReturnType<typeof cron.schedule> | null = null;

export function startScheduler() {
  if (scheduledTask) {
    return scheduledTask;
  }

  scheduledTask = cron.schedule(env.COLLECTOR_CRON, async () => {
    await collectorService.enqueueActiveFilters();
  });

  return scheduledTask;
}
