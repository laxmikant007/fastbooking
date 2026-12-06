import mongoose, { Types } from "mongoose";
import {
  BusinessModel, BranchModel, UserModel, ServiceCategoryModel, ServiceModel, EmployeeModel,
  ResourceModel, CustomerModel, AppointmentModel, PackageModel, PaymentModel,
} from "@/models";
import { Role } from "@/constants/roles";
import { AppointmentStatus, PaymentStatus, PaymentType, PaymentProviderName, ResourceType } from "@/constants/enums";
import { hashPassword } from "@/utils/password";
import { connectMongo, disconnectMongo } from "@/connections/mongo";
import { atTime } from "@/utils/interval";

/** Deterministic LCG so re-seeds are reproducible (no Math.random). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
}
const pick = <T>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length)];

export const DEMO_PASSWORD = "Password123!";
const RESOURCE_TYPES = Object.values(ResourceType);
const STATUSES = [AppointmentStatus.COMPLETED, AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW, AppointmentStatus.PENDING];

export interface SeedSummary {
  businesses: number; branches: number; employees: number; services: number; resources: number;
  customers: number; appointments: number; packages: number; payments: number; logins: Record<string, string>;
}

/** Seed a full demo dataset against the current mongoose connection. */
export async function seedDemo(): Promise<SeedSummary> {
  const r = rng(42);
  const pwd = await hashPassword(DEMO_PASSWORD);
  const models = [BusinessModel, BranchModel, UserModel, ServiceCategoryModel, ServiceModel, EmployeeModel, ResourceModel, CustomerModel, AppointmentModel, PackageModel, PaymentModel] as mongoose.Model<unknown>[];
  await Promise.all(models.map((m) => m.deleteMany({})));

  const logins: Record<string, string> = {};
  await UserModel.create({ name: "Super Admin", email: "superadmin@fastbooking.test", passwordHash: pwd, role: Role.SUPER_ADMIN });
  logins["SUPER_ADMIN"] = "superadmin@fastbooking.test";

  const businessCount = 3;
  const branchPlan = [4, 3, 3]; // 10 branches
  const allBranches: Types.ObjectId[] = [];
  const branchBiz = new Map<string, Types.ObjectId>();
  const bizBranches = new Map<string, Types.ObjectId[]>();

  const services: { id: Types.ObjectId; biz: Types.ObjectId; resourceTypes: ResourceType[]; name: string; price: number; duration: number }[] = [];
  const employees: { id: Types.ObjectId; biz: Types.ObjectId; branches: Types.ObjectId[] }[] = [];
  const customers: { id: Types.ObjectId; biz: Types.ObjectId }[] = [];

  for (let b = 0; b < businessCount; b++) {
    const owner = await UserModel.create({ name: `Owner ${b}`, email: `owner${b}@fastbooking.test`, passwordHash: pwd, role: Role.BUSINESS_OWNER });
    const business = await BusinessModel.create({ name: `Business ${b}`, ownerId: owner._id, settings: { cancellationWindowHours: 24, cancellationFeePercent: 50, rescheduleWindowHours: 12 } });
    await UserModel.updateOne({ _id: owner._id }, { businessId: business._id });
    if (b === 0) logins["BUSINESS_OWNER"] = owner.email;

    const branchIds: Types.ObjectId[] = [];
    const hours = [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: "09:00", close: "18:00" }));
    for (let i = 0; i < branchPlan[b]; i++) {
      const branch = await BranchModel.create({ businessId: business._id, name: `B${b} Branch ${i}`, address: `${i} Market St`, operatingHours: hours });
      branchIds.push(branch._id);
      allBranches.push(branch._id);
      branchBiz.set(String(branch._id), business._id);
    }
    bizBranches.set(String(business._id), branchIds);

    // one branch manager / receptionist / service-provider login per business (first business → the demo logins)
    const mgr = await UserModel.create({ name: `Manager ${b}`, email: `manager${b}@fastbooking.test`, passwordHash: pwd, role: Role.BRANCH_MANAGER, businessId: business._id, allowedBranchIds: [branchIds[0]] });
    const recep = await UserModel.create({ name: `Reception ${b}`, email: `reception${b}@fastbooking.test`, passwordHash: pwd, role: Role.RECEPTIONIST, businessId: business._id, allowedBranchIds: [branchIds[0]] });
    if (b === 0) { logins["BRANCH_MANAGER"] = mgr.email; logins["RECEPTIONIST"] = recep.email; }

    // categories + services for this business
    const cat = await ServiceCategoryModel.create({ businessId: business._id, name: `B${b} General` });
    const perBizServices = b === 0 ? 14 : 13; // 40 total
    for (let s = 0; s < perBizServices; s++) {
      const rts = r() > 0.6 ? [pick(r, RESOURCE_TYPES)] : [];
      const svc = await ServiceModel.create({
        businessId: business._id, categoryId: cat._id, name: `B${b} Service ${s}`,
        basePrice: 200 + Math.floor(r() * 800), durationMin: pick(r, [30, 45, 60]), prepTimeMin: 0, cleanupTimeMin: 0, requiredResourceTypes: rts,
      });
      services.push({ id: svc._id, biz: business._id, resourceTypes: rts, name: svc.name, price: svc.basePrice, duration: svc.durationMin });
    }

    // resources
    const perBizResources = b === 0 ? 8 : 6; // 20 total
    for (let rs = 0; rs < perBizResources; rs++) {
      await ResourceModel.create({ businessId: business._id, branchId: pick(r, branchIds), type: pick(r, RESOURCE_TYPES), name: `B${b} Resource ${rs}` });
    }

    // employees (one is a SERVICE_PROVIDER login per business)
    const perBizEmployees = b === 0 ? 10 : 10; // 30 total
    const bizServiceIds = services.filter((s) => String(s.biz) === String(business._id)).map((s) => s.id);
    for (let e = 0; e < perBizEmployees; e++) {
      const empBranches = r() > 0.7 ? branchIds.slice(0, 2) : [branchIds[e % branchIds.length]];
      const schedules = empBranches.flatMap((br) => [1, 2, 3, 4, 5].map((weekday) => ({ branchId: br, weekday, start: "09:00", end: "18:00" })));
      let userId: Types.ObjectId | undefined;
      if (e === 0) {
        const sp = await UserModel.create({ name: `Provider ${b}`, email: `provider${b}@fastbooking.test`, passwordHash: pwd, role: Role.SERVICE_PROVIDER, businessId: business._id, allowedBranchIds: empBranches });
        userId = sp._id;
        if (b === 0) logins["SERVICE_PROVIDER"] = sp.email;
      }
      const emp = await EmployeeModel.create({ businessId: business._id, userId, name: `B${b} Emp ${e}`, branchIds: empBranches, serviceIds: bizServiceIds.slice(0, 6), schedules });
      employees.push({ id: emp._id, biz: business._id, branches: empBranches });
    }

    // customers (some with portal logins)
    const perBizCustomers = b === 0 ? 34 : 33; // 100 total
    for (let c = 0; c < perBizCustomers; c++) {
      let userId: Types.ObjectId | undefined;
      if (b === 0 && c === 0) {
        const cu = await UserModel.create({ name: "Demo Customer", email: "customer@fastbooking.test", passwordHash: pwd, role: Role.CUSTOMER, businessId: business._id });
        userId = cu._id;
        logins["CUSTOMER"] = cu.email;
      }
      const cust = await CustomerModel.create({ businessId: business._id, userId, name: `B${b} Customer ${c}`, email: `b${b}cust${c}@example.com`, phone: `90000${b}${String(c).padStart(3, "0")}` });
      customers.push({ id: cust._id, biz: business._id });
    }

    // membership plans (3,3,4 → 10)
    const perBizPackages = b === 2 ? 4 : 3;
    for (let p = 0; p < perBizPackages; p++) {
      await PackageModel.create({ businessId: business._id, name: `B${b} Pack ${p}`, kind: r() > 0.5 ? "PACKAGE" : "MEMBERSHIP", totalSessions: pick(r, [5, 10, 20]), price: 2000 + Math.floor(r() * 3000), discountPercent: pick(r, [0, 10, 15]), validityDays: 180 });
    }
  }

  // 500 appointments + 200 payments
  const base = atTime("2026-11-01", "09:00");
  for (let i = 0; i < 500; i++) {
    const emp = pick(r, employees);
    const branch = pick(r, emp.branches);
    const bizServices = services.filter((s) => String(s.biz) === String(emp.biz));
    const svc = pick(r, bizServices);
    const cust = pick(r, customers.filter((c) => String(c.biz) === String(emp.biz)));
    const start = new Date(+base + Math.floor(r() * 40) * 86_400_000 + Math.floor(r() * 8) * 3_600_000);
    const end = new Date(+start + svc.duration * 60_000);
    const status = pick(r, STATUSES);
    const paid = status === AppointmentStatus.COMPLETED || status === AppointmentStatus.CONFIRMED;
    const appt = await AppointmentModel.create({
      businessId: emp.biz, branchId: branch, customerId: cust.id, employeeId: emp.id,
      services: [{ serviceId: svc.id, name: svc.name, price: svc.price, durationMin: svc.duration }],
      start, end, totalPrice: svc.price, amountPaid: paid ? svc.price : r() > 0.5 ? Math.floor(svc.price / 2) : 0, status,
    });
    if (i < 200) {
      await PaymentModel.create({
        businessId: emp.biz, appointmentId: appt._id, customerId: cust.id,
        provider: r() > 0.5 ? PaymentProviderName.STRIPE : PaymentProviderName.RAZORPAY,
        providerRef: `seed_${i}`, amount: svc.price, type: PaymentType.FULL,
        status: pick(r, [PaymentStatus.PAID, PaymentStatus.PAID, PaymentStatus.CREATED, PaymentStatus.REFUNDED]),
      });
    }
  }

  return {
    businesses: await BusinessModel.countDocuments(), branches: await BranchModel.countDocuments(),
    employees: await EmployeeModel.countDocuments(), services: await ServiceModel.countDocuments(),
    resources: await ResourceModel.countDocuments(), customers: await CustomerModel.countDocuments(),
    appointments: await AppointmentModel.countDocuments(), packages: await PackageModel.countDocuments(),
    payments: await PaymentModel.countDocuments(), logins,
  };
}

/** CLI entrypoint: `npm run seed:demo`. */
if (require.main === module) {
  (async () => {
    await connectMongo();
    const summary = await seedDemo();
    // eslint-disable-next-line no-console
    console.log("Seed complete:", JSON.stringify(summary, null, 2));
    console.log(`\nAll demo logins use password: ${DEMO_PASSWORD}`);
    await disconnectMongo();
    process.exit(0);
  })().catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  });
}
