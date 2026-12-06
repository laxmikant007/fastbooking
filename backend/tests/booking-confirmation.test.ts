import { Types } from "mongoose";

const sendEmailMock = jest.fn(async (_to: string, _subject: string, _html: string) => true);
jest.mock("@/services/email", () => ({ sendEmail: (to: string, subject: string, html: string) => sendEmailMock(to, subject, html) }));

import { BusinessModel, BranchModel, CustomerModel, ServiceModel, EmployeeModel, PaymentModel } from "@/models";
import { PaymentStatus, PaymentProviderName } from "@/constants/enums";
import { hold } from "@/services/booking";
import { handlePaidEvent } from "@/services/payment/service";
import { atTime } from "@/utils/interval";

describe("booking confirmation email on payment", () => {
  beforeEach(() => sendEmailMock.mockClear());

  it("emails the guest a receipt once their payment is verified", async () => {
    const biz = await BusinessModel.create({ name: "Hotel Sunrise", ownerId: new Types.ObjectId() });
    const branch = await BranchModel.create({ businessId: biz._id, name: "MG Road" });
    const guest = await CustomerModel.create({ businessId: biz._id, name: "Rohan Mehta", email: "rohan@example.com" });
    const svc = await ServiceModel.create({ businessId: biz._id, name: "Deluxe Room · City View", basePrice: 3200, durationMin: 60 });
    const emp = await EmployeeModel.create({ businessId: biz._id, name: "Front Desk", branchIds: [branch._id] });

    const held = await hold({
      businessId: String(biz._id), branchId: String(branch._id), customerId: String(guest._id),
      items: [{ serviceId: String(svc._id), employeeId: String(emp._id), resourceIds: [], slotStart: atTime("2026-12-20", "12:00"), slotEnd: atTime("2026-12-20", "13:00") }],
    });
    await PaymentModel.create({ businessId: biz._id, groupId: held.groupId, customerId: guest._id, provider: PaymentProviderName.STRIPE, providerRef: "pi_conf", amount: 3200, status: PaymentStatus.CREATED });

    const res = await handlePaidEvent(PaymentProviderName.STRIPE, { id: "evt_conf", type: "payment_intent.succeeded", paid: true, providerRef: "pi_conf", metadata: { groupId: held.groupId } });
    expect(res.status).toBe("processed");

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    const [to, subject, html] = sendEmailMock.mock.calls[0] as unknown as [string, string, string];
    expect(to).toBe("rohan@example.com");
    expect(subject).toContain("Hotel Sunrise");
    expect(html).toContain("Deluxe Room");
    expect(html).toContain("3200");
  });
});
