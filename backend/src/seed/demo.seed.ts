import mongoose, { Types } from "mongoose";
import {
  BusinessModel, BranchModel, UserModel, ServiceCategoryModel, ServiceModel, EmployeeModel,
  ResourceModel, CustomerModel, AppointmentModel, PackageModel, PaymentModel,
} from "@/models";
import { Role } from "@/constants/roles";
import { AppointmentStatus, PaymentStatus, PaymentType, PaymentProviderName, ResourceType } from "@/constants/enums";
import { hashPassword } from "@/utils/password";
import { connectMongo, disconnectMongo } from "@/connections/mongo";

/** Deterministic LCG so re-seeds are reproducible (no Math.random). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
}
const pick = <T>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length)];

export const DEMO_PASSWORD = "Password123!";
/** The super-admin login is provisioned separately from the generated demo accounts. */
export const SUPER_ADMIN = { name: "Laxmikant", email: "admin@fastbooking.com", password: "Demo@1234" };

const RESOURCE_TYPES = Object.values(ResourceType);
const STATUSES = [AppointmentStatus.COMPLETED, AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW, AppointmentStatus.PENDING];

const IMG = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=70`;

const HOTEL_AMENITIES = ["Free Wi-Fi", "Swimming pool", "Restaurant", "Room service", "Air conditioning", "Parking", "Fitness centre", "Spa", "Bar", "24-hour front desk", "Airport shuttle", "Breakfast included"];
const GALLERY = [
  IMG("1566073771259-6a8506099945"), IMG("1551882547-ff40c63fe5fa"), IMG("1520250497591-112f2f40a3f4"),
  IMG("1611892440504-42a792e24d32"), IMG("1618773928121-c32242e63f39"), IMG("1582719478250-c89cae4dc85b"),
  IMG("1631049307264-da0ec9d70304"), IMG("1566665797739-1674de7a421a"),
];

/** Three hotels with full marketplace detail. */
const HOTELS = [
  { name: "Hotel Sunrise", slug: "sunrise", city: "Bengaluru", rating: 4.6, reviewCount: 1284, star: 4, propertyType: "Hotel", photo: IMG("1566073771259-6a8506099945"),
    description: "A refined city hotel in the heart of Bengaluru — walking distance to shopping and nightlife, with a rooftop pool, an award-winning restaurant and warm, attentive service.",
    locations: ["MG Road", "Whitefield", "Airport Road", "Indiranagar"] },
  { name: "Hotel Avenue", slug: "avenue", city: "Mumbai", rating: 4.4, reviewCount: 962, star: 4, propertyType: "Boutique Hotel", photo: IMG("1551882547-ff40c63fe5fa"),
    description: "A stylish boutique stay steps from Marine Drive. Sea-facing rooms, a buzzing lobby bar and easy access to the best of South Mumbai.",
    locations: ["Marine Drive", "Bandra", "Andheri"] },
  { name: "Hotel Grand Mirage", slug: "mirage", city: "Goa", rating: 4.8, reviewCount: 2047, star: 5, propertyType: "Resort", photo: IMG("1520250497591-112f2f40a3f4"),
    description: "A five-star beachfront resort in North Goa with palm-fringed pools, a full-service spa and sunset views over the Arabian Sea.",
    locations: ["Calangute", "Candolim", "Panjim"] },
];

/** Room photos cycled across the generated room list. */
const ROOM_PHOTOS = [
  IMG("1611892440504-42a792e24d32"), IMG("1631049307264-da0ec9d70304"), IMG("1618773928121-c32242e63f39"),
  IMG("1582719478250-c89cae4dc85b"), IMG("1566665797739-1674de7a421a"), IMG("1595576508898-0ad5c879a061"),
];
const ROOM_META: Record<string, { occupancy: number; bed: string; amenities: string[] }> = {
  "Standard Room": { occupancy: 2, bed: "1 Queen Bed", amenities: ["Free Wi-Fi", "Air conditioning", "Flat-screen TV"] },
  "Deluxe Room": { occupancy: 2, bed: "1 King Bed", amenities: ["Free Wi-Fi", "Air conditioning", "Mini bar", "City view"] },
  "Executive Room": { occupancy: 2, bed: "1 King Bed", amenities: ["Free Wi-Fi", "Work desk", "Lounge access", "Mini bar"] },
  "Premier Room": { occupancy: 3, bed: "1 King + 1 Sofa Bed", amenities: ["Free Wi-Fi", "Pool view", "Lounge access", "Coffee machine"] },
  "Family Room": { occupancy: 4, bed: "2 Queen Beds", amenities: ["Free Wi-Fi", "Air conditioning", "Extra space", "Kids welcome"] },
  "Junior Suite": { occupancy: 3, bed: "1 King Bed + Living Area", amenities: ["Free Wi-Fi", "Separate lounge", "Bathtub", "Sea view"] },
  "Executive Suite": { occupancy: 4, bed: "1 King Bed + Living Room", amenities: ["Free Wi-Fi", "Private lounge", "Butler service", "Panoramic view"] },
};

/** Room categories (nightly tariff in ₹) composed with a view to make a realistic room list. */
const ROOM_TYPES = [
  { name: "Standard Room", price: 2200 },
  { name: "Deluxe Room", price: 3200 },
  { name: "Executive Room", price: 4200 },
  { name: "Premier Room", price: 5200 },
  { name: "Family Room", price: 5600 },
  { name: "Junior Suite", price: 6800 },
  { name: "Executive Suite", price: 8900 },
];
const VIEWS = ["Garden View", "City View", "Pool View", "Sea View"];
const PACKAGES = ["Weekend Getaway", "Honeymoon Retreat", "Business Stay", "Family Holiday", "Long-Stay Saver"];
const FACILITIES = ["Banquet Hall", "Conference Room", "Spa Suite", "Rooftop Lounge", "Poolside Cabana", "Business Centre", "Private Dining", "Gym Studio"];
const STAFF_ROLES_LABEL = ["Front Desk", "Concierge", "Guest Relations", "Reservations", "Housekeeping Lead", "Duty Manager"];

const FIRST = ["Aarav", "Vivaan", "Aditya", "Arjun", "Krishna", "Ishaan", "Rohan", "Kabir", "Ananya", "Diya", "Aadhya", "Saanvi", "Myra", "Aarohi", "Anika", "Navya", "Riya", "Meera", "Rahul", "Priya", "Neha", "Amit", "Sneha", "Karan", "Pooja", "Vikram", "Divya", "Nikhil", "Isha", "Rohit"];
const LAST = ["Sharma", "Verma", "Gupta", "Iyer", "Nair", "Reddy", "Patel", "Mehta", "Shah", "Rao", "Kapoor", "Malhotra", "Chopra", "Joshi", "Pillai", "Desai", "Menon", "Bose", "Banerjee", "Khanna"];
const fullName = (r: () => number) => `${pick(r, FIRST)} ${pick(r, LAST)}`;

export interface SeedSummary {
  businesses: number; branches: number; employees: number; services: number; resources: number;
  customers: number; appointments: number; packages: number; payments: number; logins: Record<string, string>;
}

/** Seed a full demo dataset (3 hotels) against the current mongoose connection. */
export async function seedDemo(): Promise<SeedSummary> {
  const r = rng(42);
  const pwd = await hashPassword(DEMO_PASSWORD);
  const now = new Date();
  const models = [BusinessModel, BranchModel, UserModel, ServiceCategoryModel, ServiceModel, EmployeeModel, ResourceModel, CustomerModel, AppointmentModel, PackageModel, PaymentModel] as mongoose.Model<unknown>[];
  await Promise.all(models.map((m) => m.deleteMany({})));

  const logins: Record<string, string> = {};
  const adminPwd = await hashPassword(SUPER_ADMIN.password);
  await UserModel.create({ name: SUPER_ADMIN.name, email: SUPER_ADMIN.email, passwordHash: adminPwd, role: Role.SUPER_ADMIN });
  logins["SUPER_ADMIN"] = SUPER_ADMIN.email;

  const branchPlan = HOTELS.map((h) => h.locations.length); // [4, 3, 3] = 10 properties
  const perBizServices = [14, 13, 13]; // 40 rooms total
  const perBizResources = [8, 6, 6]; // 20 facilities total
  const perBizEmployees = [10, 10, 10]; // 30 staff total
  const perBizCustomers = [34, 33, 33]; // 100 guests total
  const perBizPackages = [3, 3, 4]; // 10 offers total

  const services: { id: Types.ObjectId; biz: Types.ObjectId; name: string; price: number; duration: number }[] = [];
  const employees: { id: Types.ObjectId; biz: Types.ObjectId; branches: Types.ObjectId[] }[] = [];
  const customers: { id: Types.ObjectId; biz: Types.ObjectId }[] = [];

  for (let b = 0; b < HOTELS.length; b++) {
    const hotel = HOTELS[b];
    const owner = await UserModel.create({ name: `${fullName(r)} (Owner)`, email: `owner@${hotel.slug}.fastbooking.test`, passwordHash: pwd, role: Role.BUSINESS_OWNER });
    const amenities = [...HOTEL_AMENITIES].sort(() => r() - 0.5).slice(0, 8);
    const gallery = [hotel.photo, ...[...GALLERY].sort(() => r() - 0.5).slice(0, 5)];
    const business = await BusinessModel.create({
      name: hotel.name, ownerId: owner._id, photoUrl: hotel.photo,
      city: hotel.city, description: hotel.description, rating: hotel.rating, reviewCount: hotel.reviewCount,
      starCategory: hotel.star, propertyType: hotel.propertyType, amenities, images: gallery,
      policies: { checkIn: "2:00 PM", checkOut: "11:00 AM", cancellation: "Free cancellation up to 24 hours before check-in." },
      settings: { cancellationWindowHours: 24, cancellationFeePercent: 50, rescheduleWindowHours: 12 },
    });
    await UserModel.updateOne({ _id: owner._id }, { businessId: business._id });
    if (b === 0) logins["BUSINESS_OWNER"] = owner.email;

    const branchIds: Types.ObjectId[] = [];
    const hours = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: "00:00", close: "23:59" })); // hotels run every day
    for (let i = 0; i < branchPlan[b]; i++) {
      const branch = await BranchModel.create({ businessId: business._id, name: `${hotel.name} — ${hotel.locations[i]}`, address: `${hotel.locations[i]}`, operatingHours: hours });
      branchIds.push(branch._id);
    }

    // one manager / receptionist login per hotel (first hotel → the printed demo logins)
    const mgr = await UserModel.create({ name: `${fullName(r)} (Manager)`, email: `manager@${hotel.slug}.fastbooking.test`, passwordHash: pwd, role: Role.BRANCH_MANAGER, businessId: business._id, allowedBranchIds: [branchIds[0]] });
    const recep = await UserModel.create({ name: `${fullName(r)} (Reception)`, email: `reception@${hotel.slug}.fastbooking.test`, passwordHash: pwd, role: Role.RECEPTIONIST, businessId: business._id, allowedBranchIds: [branchIds[0]] });
    if (b === 0) { logins["BRANCH_MANAGER"] = mgr.email; logins["RECEPTIONIST"] = recep.email; }

    // rooms (services), composed from room type × view for a realistic room list
    const cat = await ServiceCategoryModel.create({ businessId: business._id, name: "Rooms & Suites" });
    for (let s = 0; s < perBizServices[b]; s++) {
      const base = ROOM_TYPES[s % ROOM_TYPES.length];
      const view = VIEWS[Math.floor(s / ROOM_TYPES.length) % VIEWS.length];
      const roomName = `${base.name} · ${view}`;
      const price = base.price + Math.floor(r() * 400);
      const meta = ROOM_META[base.name] ?? { occupancy: 2, bed: "1 Queen Bed", amenities: ["Free Wi-Fi"] };
      const roomImages = [ROOM_PHOTOS[s % ROOM_PHOTOS.length], ...[...ROOM_PHOTOS].sort(() => r() - 0.5).slice(0, 3)];
      const svc = await ServiceModel.create({
        businessId: business._id, categoryId: cat._id, name: roomName, photoUrl: ROOM_PHOTOS[s % ROOM_PHOTOS.length],
        images: roomImages, maxOccupancy: meta.occupancy, bedConfig: meta.bed, amenities: meta.amenities,
        quantity: pick(r, [4, 6, 8, 10, 12]),
        basePrice: price, durationMin: 60, prepTimeMin: 0, cleanupTimeMin: 0, requiredResourceTypes: [],
      });
      services.push({ id: svc._id, biz: business._id, name: roomName, price, duration: 60 });
    }

    // facilities (resources)
    for (let rs = 0; rs < perBizResources[b]; rs++) {
      await ResourceModel.create({ businessId: business._id, branchId: pick(r, branchIds), type: pick(r, RESOURCE_TYPES), name: `${FACILITIES[rs % FACILITIES.length]} ${Math.floor(rs / FACILITIES.length) + 1}` });
    }

    // staff (employees); one is a SERVICE_PROVIDER login per hotel
    const bizServiceIds = services.filter((x) => String(x.biz) === String(business._id)).map((x) => x.id);
    for (let e = 0; e < perBizEmployees[b]; e++) {
      const empBranches = r() > 0.7 ? branchIds.slice(0, 2) : [branchIds[e % branchIds.length]];
      const schedules = empBranches.flatMap((br) => [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ branchId: br, weekday, start: "00:00", end: "23:59" })));
      let userId: Types.ObjectId | undefined;
      if (e === 0) {
        const sp = await UserModel.create({ name: `${fullName(r)} (Front Desk)`, email: `frontdesk@${hotel.slug}.fastbooking.test`, passwordHash: pwd, role: Role.SERVICE_PROVIDER, businessId: business._id, allowedBranchIds: empBranches });
        userId = sp._id;
        if (b === 0) logins["SERVICE_PROVIDER"] = sp.email;
      }
      const emp = await EmployeeModel.create({ businessId: business._id, userId, name: `${pick(r, STAFF_ROLES_LABEL)} — ${fullName(r)}`, branchIds: empBranches, serviceIds: bizServiceIds, schedules });
      employees.push({ id: emp._id, biz: business._id, branches: empBranches });
    }

    // guests (customers); one has a portal login
    for (let c = 0; c < perBizCustomers[b]; c++) {
      let userId: Types.ObjectId | undefined;
      if (b === 0 && c === 0) {
        const cu = await UserModel.create({ name: "Demo Guest", email: "guest@fastbooking.com", passwordHash: pwd, role: Role.CUSTOMER });
        userId = cu._id;
        logins["CUSTOMER"] = cu.email;
      }
      const name = fullName(r);
      const cust = await CustomerModel.create({ businessId: business._id, userId, name, email: `${name.toLowerCase().replace(/\s+/g, ".")}.${b}${c}@example.com`, phone: `9${String(800000000 + b * 100000 + c).slice(0, 9)}` });
      customers.push({ id: cust._id, biz: business._id });
    }

    // stay packages / offers
    for (let p = 0; p < perBizPackages[b]; p++) {
      await PackageModel.create({ businessId: business._id, name: PACKAGES[p % PACKAGES.length], kind: r() > 0.5 ? "PACKAGE" : "MEMBERSHIP", totalSessions: pick(r, [2, 3, 5, 7]), price: 6000 + Math.floor(r() * 12000), discountPercent: pick(r, [0, 10, 15]), validityDays: 180 });
    }
  }

  // 500 bookings — the first 70 are upcoming (future, CONFIRMED) so the admin dashboard shows a live pipeline.
  for (let i = 0; i < 500; i++) {
    const emp = pick(r, employees);
    const branch = pick(r, emp.branches);
    const bizServices = services.filter((s) => String(s.biz) === String(emp.biz));
    const svc = pick(r, bizServices);
    const cust = pick(r, customers.filter((c) => String(c.biz) === String(emp.biz)));

    const upcoming = i < 70;
    const start = upcoming
      ? new Date(+now + (1 + Math.floor(r() * 30)) * 86_400_000 + (9 + Math.floor(r() * 10)) * 3_600_000)
      : new Date(+now - (1 + Math.floor(r() * 45)) * 86_400_000 + Math.floor(r() * 10) * 3_600_000);
    const end = new Date(+start + svc.duration * 60_000);
    const status = upcoming ? AppointmentStatus.CONFIRMED : pick(r, STATUSES);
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
    console.log(`\nSuper admin: ${SUPER_ADMIN.email} / ${SUPER_ADMIN.password}`);
    console.log(`All other demo logins use password: ${DEMO_PASSWORD}`);
    await disconnectMongo();
    process.exit(0);
  })().catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  });
}
