import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: resolve(__dirname, "../../../../.env")
});

const booleanFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === "boolean") {
      return value;
    }

    const normalized = value.trim().toLowerCase();

    return normalized === "true" || normalized === "1" || normalized === "yes";
  });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3333),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.coerce.number().default(6379),
  ENABLE_WORKERS: booleanFromEnv.default(false),
  ENABLE_SCHEDULER: booleanFromEnv.default(false),
  INFOJOBS_CLIENT_ID: z.string().optional(),
  INFOJOBS_CLIENT_SECRET: z.string().optional(),
  INFOJOBS_BASE_URL: z.string().default("https://api.infojobs.net/api/7"),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  COLLECTOR_CRON: z.string().default("0 8 * * *")
});

export const env = envSchema.parse(process.env);
