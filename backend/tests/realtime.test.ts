import { Types } from "mongoose";
import { NotificationModel, ReservationModel } from "@/models";
import { notify } from "@/services/notify";
import { reservationSweeper, runGuarded } from "@/jobs";
import { setIO, emitToBranch } from "@/sockets";
import { atTime } from "@/utils/interval";

describe("realtime, notifications and jobs", () => {
  afterEach(() => setIO(null));

  it("notify persists an in-app notification", async () => {
    const userId = new Types.ObjectId();
    await notify({ userId, type: "booking.confirmed", title: "Booked" });
    expect(await NotificationModel.countDocuments({ userId, type: "booking.confirmed" })).toBe(1);
  });

  it("emits appointment events only to the owning branch room", () => {
    const calls: Array<{ room: string; event: string }> = [];
    setIO({ to: (room: string) => ({ emit: (event: string) => calls.push({ room, event }) }) } as never);
    emitToBranch("branch-123", "appointment", { type: "confirmed" });
    expect(calls).toEqual([{ room: "branch:branch-123", event: "appointment" }]);
  });

  it("reservation sweeper deletes only expired holds", async () => {
    const base = { businessId: new Types.ObjectId(), branchId: new Types.ObjectId(), employeeId: new Types.ObjectId(), slotStart: atTime("2026-12-07", "10:00"), slotEnd: atTime("2026-12-07", "11:00") };
    await ReservationModel.create({ ...base, expiresAt: new Date(Date.now() - 1000) }); // expired
    await ReservationModel.create({ ...base, employeeId: new Types.ObjectId(), expiresAt: new Date(Date.now() + 60_000) }); // live
    const deleted = await reservationSweeper();
    expect(deleted).toBe(1);
    expect(await ReservationModel.countDocuments({})).toBe(1);
  });

  it("runGuarded runs a job once under concurrent invocation", async () => {
    let runs = 0;
    const slow = () => new Promise<void>((r) => setTimeout(() => { runs++; r(); }, 20));
    await Promise.all([runGuarded("j", slow), runGuarded("j", slow)]);
    expect(runs).toBe(1);
  });
});
