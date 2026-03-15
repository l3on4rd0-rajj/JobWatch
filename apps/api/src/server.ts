import { env } from "./config/env.js";
import { buildApp } from "./app.js";

const start = async () => {
  const app = await buildApp();

  if (env.ENABLE_WORKERS) {
    const [{ startCollectorWorker }, { startDeliveryWorker }] = await Promise.all([
      import("./workers/collector.worker.js"),
      import("./workers/delivery.worker.js")
    ]);

    startCollectorWorker();
    startDeliveryWorker();
  }

  if (env.ENABLE_SCHEDULER) {
    const { startScheduler } = await import("./cron/scheduler.js");
    startScheduler();
  }

  try {
    await app.listen({
      port: env.PORT,
      host: "0.0.0.0"
    });

    console.log(`API running on port ${env.PORT}`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
