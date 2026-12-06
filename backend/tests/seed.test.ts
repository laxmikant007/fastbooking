import { seedDemo } from "@/seed/demo.seed";

describe("demo seeder", () => {
  it("creates at least the required demo dataset and all six role logins", async () => {
    const s = await seedDemo();
    expect(s.businesses).toBeGreaterThanOrEqual(3);
    expect(s.branches).toBeGreaterThanOrEqual(10);
    expect(s.employees).toBeGreaterThanOrEqual(30);
    expect(s.services).toBeGreaterThanOrEqual(40);
    expect(s.resources).toBeGreaterThanOrEqual(20);
    expect(s.customers).toBeGreaterThanOrEqual(100);
    expect(s.appointments).toBeGreaterThanOrEqual(500);
    expect(s.packages).toBeGreaterThanOrEqual(10);
    expect(s.payments).toBeGreaterThanOrEqual(200);
    for (const role of ["SUPER_ADMIN", "BUSINESS_OWNER", "BRANCH_MANAGER", "RECEPTIONIST", "SERVICE_PROVIDER", "CUSTOMER"]) {
      expect(s.logins[role]).toBeTruthy();
    }
  }, 60000);
});
