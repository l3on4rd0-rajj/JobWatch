import { Worker } from "bullmq";

import { redisOptions } from "../lib/redis.js";
import { collectorService } from "../services/collector.service.js";

export function startCollectorWorker() {
  return new Worker(
    "collector",
    async (job) => {
      if (job.name !== "collect-filter") {
        return null;
      }

      return collectorService.collectForFilter(job.data.filterProfileId);
    },
    {
      connection: redisOptions
    }
  );
}

if (process.argv[1]?.includes("collector.worker")) {
  startCollectorWorker();
}
