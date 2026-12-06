import mongoose from "mongoose";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

/** Connect to MongoDB Atlas. Builds all registered model indexes. */
export async function connectMongo(uri: string = env.mongoUri): Promise<typeof mongoose> {
  if (!uri) throw new Error("MONGODB_URI is not set");
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  logger.info("MongoDB connected");
  return mongoose;
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect();
}
