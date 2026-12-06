import { Request } from "express";
import { Types } from "mongoose";
import { BranchModel, BusinessModel } from "@/models";
import { scopedQuery, assertBranchAllowed } from "@/utils/scopedQuery";
import { Role } from "@/constants/roles";
import { ApiError } from "@/utils/apiError";

const req = (auth: Partial<Request["auth"]>): Request => ({ auth } as unknown as Request);

async function seed() {
  const [x, y] = await BusinessModel.create([{ name: "X", ownerId: new Types.ObjectId() }, { name: "Y", ownerId: new Types.ObjectId() }]);
  const a = await BranchModel.create({ businessId: x._id, name: "A" });
  const b = await BranchModel.create({ businessId: x._id, name: "B" });
  const c = await BranchModel.create({ businessId: y._id, name: "C" });
  return { x, y, a, b, c };
}

describe("tenant & branch isolation", () => {
  it("business owner sees only their own business's branches", async () => {
    const { x } = await seed();
    const rows = await scopedQuery(BranchModel, req({ role: Role.BUSINESS_OWNER, businessId: String(x._id), allowedBranchIds: [] }));
    expect(rows.map((r) => r.name).sort()).toEqual(["A", "B"]);
  });

  it("branch-scoped user sees only allowed branches", async () => {
    const { x, a } = await seed();
    const rows = await scopedQuery(BranchModel, req({ role: Role.BRANCH_MANAGER, businessId: String(x._id), allowedBranchIds: [String(a._id)] }));
    expect(rows.map((r) => r.name)).toEqual(["A"]);
  });

  it("cross-tenant read is denied (business Y cannot see X)", async () => {
    const { y } = await seed();
    const rows = await scopedQuery(BranchModel, req({ role: Role.BUSINESS_OWNER, businessId: String(y._id), allowedBranchIds: [] }));
    expect(rows.map((r) => r.name)).toEqual(["C"]);
  });

  it("super admin bypasses business scope", async () => {
    await seed();
    const rows = await scopedQuery(BranchModel, req({ role: Role.SUPER_ADMIN, businessId: null, allowedBranchIds: [] }));
    expect(rows.map((r) => r.name).sort()).toEqual(["A", "B", "C"]);
  });

  it("assertBranchAllowed rejects a branch outside the allowed set", async () => {
    const { x, a, b } = await seed();
    const r = req({ role: Role.RECEPTIONIST, businessId: String(x._id), allowedBranchIds: [String(a._id)] });
    expect(() => assertBranchAllowed(r, b._id)).toThrow(ApiError);
    expect(() => assertBranchAllowed(r, a._id)).not.toThrow();
  });
});
