import mongoose from "mongoose";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";
import { ReservationModel } from "@/models";

/** Connect to MongoDB. Builds all registered model indexes. */
export async function connectMongo(uri: string = env.mongoUri): Promise<typeof mongoose> {
  if (!uri) throw new Error("MONGODB_URI is not set");
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  logger.info("MongoDB connected");
  // Reservations changed to allow employee-free hotel-stay holds: the old unique {employeeId, slotStart}
  // index must become partial. syncIndexes drops the stale index and builds the partial one (ephemeral collection).
  try {
    await ReservationModel.syncIndexes();
  } catch (err) {
    logger.warn({ err }, "ReservationModel.syncIndexes failed (non-fatal)");
  }
  return mongoose;
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect();
}
