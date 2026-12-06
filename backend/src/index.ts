import http from "http";
import { buildApp } from "@/app";
import { connectMongo } from "@/connections/mongo";
import { initSocket } from "@/sockets";
import { registerJobs } from "@/jobs";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

async function bootstrap() {
  await connectMongo();
  const app = buildApp();
  const server = http.createServer(app);
  initSocket(server);
  registerJobs();
  server.listen(env.port, () => logger.info(`API listening on :${env.port}`));
}

bootstrap().catch((err) => {
  logger.error({ err }, "Failed to start");
  process.exit(1);
});
