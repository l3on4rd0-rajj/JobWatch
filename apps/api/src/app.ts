import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { registerErrorHandler } from "./middlewares/error.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import destinationRoutes from "./modules/destinations/destinations.routes.js";
import filtersRoutes from "./modules/filters/filters.routes.js";

export async function buildApp() {
  const app = Fastify({
    loggerInstance: logger
  });

  await app.register(cors);

  await app.register(jwt, {
    secret: env.JWT_SECRET
  });

  registerErrorHandler(app);

  app.get("/health", async () => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  app.register(authRoutes, { prefix: "/auth" });
  app.register(destinationRoutes, { prefix: "/destinations" });
  app.register(filtersRoutes, { prefix: "/filters" });

  return app;
}
