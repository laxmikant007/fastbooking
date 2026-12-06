import { Types } from "mongoose";
import { ReservationModel, AppointmentModel, PaymentModel, ProcessedWebhookModel, ServiceModel, EmployeeModel } from "@/models";
import { PaymentStatus, PaymentProviderName } from "@/constants/enums";
import { hold } from "@/services/booking";
import { handlePaidEvent } from "@/services/payment/service";
import { getProvider } from "@/services/payment";
import { atTime } from "@/utils/interval";

const biz = new Types.ObjectId();
const branch = new Types.ObjectId();
const customer = new Types.ObjectId();

async function heldGroupWithPayment() {
  const s = await ServiceModel.create({ businessId: biz, name: "Cut", basePrice: 100, durationMin: 60 });
  const e = await EmployeeModel.create({ businessId: biz, name: "Emp", branchIds: [branch] });
  const held = await hold({
    businessId: String(biz), branchId: String(branch), customerId: String(customer),
    items: [{ serviceId: String(s._id), employeeId: String(e._id), resourceIds: [], slotStart: atTime("2026-12-07", "10:00"), slotEnd: atTime("2026-12-07", "11:00") }],
  });
  await PaymentModel.create({ businessId: biz, groupId: held.groupId, customerId: customer, provider: PaymentProviderName.STRIPE, providerRef: "pi_1", amount: 100, status: PaymentStatus.CREATED });
  return held;
}

describe("payment webhook idempotency", () => {
  const event = { id: "evt_1", type: "payment_intent.succeeded", paid: true, providerRef: "pi_1", metadata: { groupId: "" } };

  it("a duplicate webhook does not create a second appointment or payment transition", async () => {
    const held = await heldGroupWithPayment();
    const ev = { ...event, metadata: { groupId: held.groupId } };

    const first = await handlePaidEvent(PaymentProviderName.STRIPE, ev);
    expect(first.status).toBe("processed");
    const second = await handlePaidEvent(PaymentProviderName.STRIPE, ev);
    expect(second.status).toBe("duplicate");

    expect(await ProcessedWebhookModel.countDocuments({ providerEventId: "evt_1" })).toBe(1);
    expect(await AppointmentModel.countDocuments({ groupId: held.groupId })).toBe(1);
    expect(await ReservationModel.countDocuments({ groupId: held.groupId })).toBe(0);
    const payment = await PaymentModel.findOne({ providerRef: "pi_1" });
    expect(payment!.status).toBe(PaymentStatus.PAID);
    expect(payment!.appointmentId).toBeTruthy();
  });

  it("ignores non-paid events", async () => {
    const res = await handlePaidEvent(PaymentProviderName.STRIPE, { ...event, paid: false });
    expect(res.status).toBe("ignored");
  });

  it("rejects a webhook with an invalid signature (no state change)", () => {
    const provider = getProvider(PaymentProviderName.RAZORPAY);
    expect(() => provider.verifyWebhook(Buffer.from('{"event":"payment.captured"}'), { "x-razorpay-signature": "deadbeef" })).toThrow();
  });
});
