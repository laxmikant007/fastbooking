import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { CustomerModel, AppointmentModel, NotificationModel, UserModel } from "@/models";
import { authGuard } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";

const router = Router();
router.use(authGuard);

/** The Customer profile for the logged-in user (created on demand for their business). */
async function myCustomer(req: Parameters<typeof asyncHandler>[0] extends never ? never : import("express").Request) {
  const userId = new Types.ObjectId(req.auth!.userId);
  let customer = await CustomerModel.findOne({ userId });
  if (!customer && req.auth!.businessId) {
    customer = await CustomerModel.create({ businessId: req.auth!.businessId, userId, name: "Customer", email: "" });
  }
  return customer;
}

router.get("/customer", asyncHandler(async (req, res) => sendResponse(res, await myCustomer(req))));

/** The signed-in user's own profile. */
router.get("/profile", asyncHandler(async (req, res) => {
  const user = await UserModel.findById(req.auth!.userId).select("name email role").lean();
  const customer = await CustomerModel.findOne({ userId: req.auth!.userId }).select("phone").lean();
  sendResponse(res, { ...user, phone: customer?.phone ?? "" });
}));

/** Update the user's own name / phone (propagated to their customer profiles). */
router.patch("/profile", validateBody(z.object({ name: z.string().min(1).optional(), phone: z.string().max(20).optional() })), asyncHandler(async (req, res) => {
  const { name, phone } = req.body as { name?: string; phone?: string };
  if (name) await UserModel.updateOne({ _id: req.auth!.userId }, { name });
  const custUpdate: Record<string, string> = {};
  if (name) custUpdate.name = name;
  if (phone !== undefined) custUpdate.phone = phone;
  if (Object.keys(custUpdate).length) await CustomerModel.updateMany({ userId: req.auth!.userId }, custUpdate);
  const user = await UserModel.findById(req.auth!.userId).select("name email role").lean();
  sendResponse(res, { ...user, phone: phone ?? "" });
}));

router.get("/appointments", asyncHandler(async (req, res) => {
  // A guest may have booked at more than one hotel — aggregate every customer profile tied to this user.
  const userId = new Types.ObjectId(req.auth!.userId);
  const customers = await CustomerModel.find({ userId }).select("_id").lean();
  const ids = customers.map((c) => c._id);
  const appts = ids.length
    ? await AppointmentModel.find({ customerId: { $in: ids } }).sort({ start: -1 })
        .populate<{ businessId: { name?: string; city?: string; photoUrl?: string } | null }>({ path: "businessId", select: "name city photoUrl" })
        .populate<{ branchId: { name?: string } | null }>({ path: "branchId", select: "name" })
        .lean()
    : [];
  const shaped = appts.map((a) => ({
    ...a,
    hotel: { name: a.businessId?.name ?? null, city: a.businessId?.city ?? null, photoUrl: a.businessId?.photoUrl ?? null },
    property: a.branchId?.name ?? null,
    businessId: undefined, branchId: undefined,
  }));
  sendResponse(res, shaped);
}));

/** Register a web-push (FCM) device token for the logged-in user. */
router.post("/device-token", validateBody(z.object({ token: z.string().min(1) })), asyncHandler(async (req, res) => {
  await UserModel.updateOne({ _id: req.auth!.userId }, { $addToSet: { fcmTokens: req.body.token } });
  sendResponse(res, { registered: true });
}));

router.get("/notifications", asyncHandler(async (req, res) => {
  const items = await NotificationModel.find({ userId: req.auth!.userId }).sort({ createdAt: -1 }).limit(50).lean();
  sendResponse(res, items);
}));

export default router;
