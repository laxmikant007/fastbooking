import { Router } from "express";
import { validateBody } from "@/middlewares/validate";
import { registerSchema, loginSchema } from "./auth.validator";
import * as controller from "./auth.controller";

const router = Router();
router.post("/register", validateBody(registerSchema), controller.register);
router.post("/login", validateBody(loginSchema), controller.login);
export default router;
