import { ReservationModel, ProcessedWebhookModel, UserModel } from "@/models";

type IndexSpec = [Record<string, unknown>, Record<string, unknown>?];

function findIndex(model: { schema: { indexes(): IndexSpec[] } }, keys: Record<string, number>) {
  return model.schema.indexes().find(([k]) => JSON.stringify(k) === JSON.stringify(keys));
}

describe("model indexes", () => {
  it("Reservation enforces a unique (employeeId, slotStart) index", () => {
    const idx = findIndex(ReservationModel, { employeeId: 1, slotStart: 1 });
    expect(idx).toBeDefined();
    expect(idx![1]?.unique).toBe(true);
  });

  it("Reservation enforces a unique partial (resourceIds, slotStart) index", () => {
    const idx = findIndex(ReservationModel, { resourceIds: 1, slotStart: 1 });
    expect(idx).toBeDefined();
    expect(idx![1]?.unique).toBe(true);
  });

  it("Reservation has a TTL index on expiresAt", () => {
    const idx = findIndex(ReservationModel, { expiresAt: 1 });
    expect(idx).toBeDefined();
    expect(idx![1]?.expireAfterSeconds).toBe(0);
  });

  it("ProcessedWebhook enforces a unique (provider, providerEventId) index", () => {
    const idx = findIndex(ProcessedWebhookModel, { provider: 1, providerEventId: 1 });
    expect(idx).toBeDefined();
    expect(idx![1]?.unique).toBe(true);
  });

  it("User enforces a unique email index", () => {
    const idx = findIndex(UserModel, { email: 1 });
    expect(idx).toBeDefined();
    expect(idx![1]?.unique).toBe(true);
  });
});
