import pino from "pino";
import { env } from "@/config/env";

/** Single pino logger. JSON to stdout in prod (docker logs -f), pretty in dev. */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (env.nodeEnv === "production" ? "info" : "debug"),
  base: { service: "fastbooking-api" },
  ...(env.nodeEnv !== "production"
    ? { transport: { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:standard" } } }
    : {}),
});
