import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import * as authService from "./auth.service";

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  sendResponse(res, result, StatusCodes.CREATED);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  sendResponse(res, result, StatusCodes.OK);
});

export const googleAuth = asyncHandler(async (req, res) => {
  const result = await authService.loginWithGoogle(req.body.idToken);
  sendResponse(res, result, StatusCodes.OK);
});
