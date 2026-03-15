import { Worker } from "bullmq";

import { redisOptions } from "../lib/redis.js";
import { deliveryService } from "../services/delivery.service.js";

export function startDeliveryWorker() {
  return new Worker(
    "delivery",
    async (job) => {
      if (job.name !== "deliver-job") {
        return null;
      }

      return deliveryService.deliverJob(job.data);
    },
    {
      connection: redisOptions
    }
  );
}

if (process.argv[1]?.includes("delivery.worker")) {
  startDeliveryWorker();
}
