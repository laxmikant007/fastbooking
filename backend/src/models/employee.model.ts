import { Schema, model, Types, InferSchemaType } from "mongoose";

/** Recurring weekly working window at a given branch. */
const workScheduleSchema = new Schema(
  {
    branchId: { type: Schema.Types.ObjectId, ref: "Branch", required: true },
    weekday: { type: Number, min: 0, max: 6, required: true },
    start: { type: String, required: true }, // "HH:MM"
    end: { type: String, required: true },
  },
  { _id: false },
);

const breakSchema = new Schema(
  { branchId: { type: Schema.Types.ObjectId, ref: "Branch" }, weekday: { type: Number, min: 0, max: 6 }, start: String, end: String },
  { _id: false },
);

const leaveSchema = new Schema(
  { start: { type: Date, required: true }, end: { type: Date, required: true }, approved: { type: Boolean, default: true } },
  { _id: false },
);

const employeeSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true },
    branchIds: { type: [Schema.Types.ObjectId], ref: "Branch", default: [], index: true },
    skills: { type: [String], default: [] },
    serviceIds: { type: [Schema.Types.ObjectId], ref: "Service", default: [] },
    schedules: { type: [workScheduleSchema], default: [] },
    breaks: { type: [breakSchema], default: [] },
    leaves: { type: [leaveSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type Employee = InferSchemaType<typeof employeeSchema> & { _id: Types.ObjectId };
export const EmployeeModel = model("Employee", employeeSchema);
