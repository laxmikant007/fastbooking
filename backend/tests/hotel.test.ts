import { Types } from "mongoose";
import { BusinessModel, BranchModel, ServiceModel, ReservationModel } from "@/models";
import { roomAvailability, holdStay, nightsBetween, priceBreakdown } from "@/services/hotel";

async function hotelRoom(quantity: number, rate = 3000) {
  const biz = await BusinessModel.create({ name: "Hotel Sunrise", ownerId: new Types.ObjectId(), city: "Bengaluru" });
  const branch = await BranchModel.create({ businessId: biz._id, name: "MG Road" });
  const room = await ServiceModel.create({ businessId: biz._id, name: "Deluxe Room", basePrice: rate, durationMin: 60, quantity });
  return { biz, branch, room };
}
const customer = () => String(new Types.ObjectId());
const stay = (biz: string, branch: string, room: string, ci: string, co: string) =>
  ({ businessId: biz, branchId: branch, roomTypeId: room, checkIn: ci, checkOut: co, customerId: customer() });

describe("hotel pricing & availability", () => {
  it("computes nights and a taxed price breakdown server-side", () => {
    expect(nightsBetween("2026-12-20", "2026-12-22")).toBe(2);
    const b = priceBreakdown(3000, 2, 1);
    expect(b).toMatchObject({ subtotal: 6000, taxes: 720, total: 6720, nights: 2 });
  });

  it("reports availability against room-type quantity", async () => {
    const { room } = await hotelRoom(2);
    const a = await roomAvailability(String(room._id), "2026-12-20", "2026-12-22", 1);
    expect(a.available).toBe(true);
    expect(a.availableCount).toBe(2);
    expect(a.total).toBe(6720);
  });

  it("holds inventory and reduces availability for overlapping dates", async () => {
    const { biz, branch, room } = await hotelRoom(1);
    const held = await holdStay(stay(String(biz._id), String(branch._id), String(room._id), "2026-12-20", "2026-12-23"));
    expect(held.nights).toBe(3);
    expect(held.total).toBe(priceBreakdown(3000, 3, 1).total);
    const after = await roomAvailability(String(room._id), "2026-12-21", "2026-12-24", 1);
    expect(after.available).toBe(false); // the only room is taken for overlapping nights
    const nonOverlap = await roomAvailability(String(room._id), "2026-12-23", "2026-12-25", 1);
    expect(nonOverlap.available).toBe(true); // same-day checkout/checkin is fine (half-open)
  });

  it("never oversubscribes the last room under concurrent holds", async () => {
    const { biz, branch, room } = await hotelRoom(1);
    const s = () => holdStay(stay(String(biz._id), String(branch._id), String(room._id), "2026-12-20", "2026-12-22"));
    const results = await Promise.allSettled([s(), s()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await ReservationModel.countDocuments({ serviceIds: room._id })).toBe(1);
  });
});
