import { Router } from "express";
import { z } from "zod";
import { validateBody } from "@/middlewares/validate";
import { registerSchema, loginSchema } from "./auth.validator";
import * as controller from "./auth.controller";

const router = Router();
router.post("/register", validateBody(registerSchema), controller.register);
router.post("/login", validateBody(loginSchema), controller.login);
router.post("/google", validateBody(z.object({ idToken: z.string().min(1) })), controller.googleAuth);
export default router;
