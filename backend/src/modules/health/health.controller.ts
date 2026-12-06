import { RequestHandler } from "express";
import mongoose from "mongoose";
import { sendResponse } from "@/utils/apiResponse";

/** Liveness + dependency readiness. */
export const getHealth: RequestHandler = (_req, res) => {
  sendResponse(res, {
    status: "ok",
    uptime: process.uptime(),
    mongo: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
};
