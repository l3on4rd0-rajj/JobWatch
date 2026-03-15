import { Queue } from "bullmq";
import { redisOptions } from "./redis.js";

export const collectorQueue = new Queue("collector", {
  connection: redisOptions
});

export const deliveryQueue = new Queue("delivery", {
  connection: redisOptions
});
