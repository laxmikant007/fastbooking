import schedule from "node-schedule";
import { ReservationModel, AppointmentModel, PurchasedPackageModel } from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { logger } from "@/utils/logger";

const running = new Set<string>();

/** Run a job body at most once concurrently — a second overlapping run is skipped (idempotency guard). */
export async function runGuarded<T>(name: string, fn: () => Promise<T>): Promise<T | undefined> {
  if (running.has(name)) {
    logger.debug({ job: name }, "skipped — already running");
    return undefined;
  }
  running.add(name);
  try {
    return await fn();
  } finally {
    running.delete(name);
  }
}

/** Delete reservations whose hold has expired (backup to the Mongo TTL index). */
export async function reservationSweeper() {
  const { deletedCount } = await ReservationModel.deleteMany({ expiresAt: { $lte: new Date() } });
  if (deletedCount) logger.info({ deletedCount }, "reservation sweeper released expired holds");
  return deletedCount ?? 0;
}

/** Flag appointments ~24h out as reminded (email/socket handled by notify in a real deployment). */
export async function appointmentReminders() {
  const from = new Date(Date.now() + 23 * 3_600_000);
  const to = new Date(Date.now() + 25 * 3_600_000);
  return AppointmentModel.find({ status: AppointmentStatus.CONFIRMED, start: { $gte: from, $lte: to } }).lean();
}

/** Expire purchased packages past their validity. */
export async function membershipExpiry() {
  const { modifiedCount } = await PurchasedPackageModel.updateMany(
    { expiresAt: { $lte: new Date() }, remainingSessions: { $gt: 0 } },
    { $set: { remainingSessions: 0 } },
  );
  return modifiedCount ?? 0;
}

/** Register cron-style jobs (skipped in tests). */
export function registerJobs() {
  schedule.scheduleJob("*/1 * * * *", () => runGuarded("reservationSweeper", reservationSweeper));
  schedule.scheduleJob("*/15 * * * *", () => runGuarded("appointmentReminders", appointmentReminders));
  schedule.scheduleJob("0 * * * *", () => runGuarded("membershipExpiry", membershipExpiry));
  logger.info("scheduled jobs registered");
}
