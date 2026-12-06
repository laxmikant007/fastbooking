import http from "http";
import { buildApp } from "@/app";
import { connectMongo } from "@/connections/mongo";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

async function bootstrap() {
  await connectMongo();
  const app = buildApp();
  const server = http.createServer(app);
  // Socket.IO + scheduled jobs are attached in later phases (sockets/, jobs/).
  server.listen(env.port, () => logger.info(`API listening on :${env.port}`));
}

bootstrap().catch((err) => {
  logger.error({ err }, "Failed to start");
  process.exit(1);
});
