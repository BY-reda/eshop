import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { register, login, getMe, refreshToken, logout, changePassword } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, getMe);
router.post("/refresh", refreshToken);
router.post("/logout", logout);
router.patch("/change-password", requireAuth, changePassword);

export default router;