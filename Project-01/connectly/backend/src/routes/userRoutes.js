import express from "express";
import { getCurrentUser } from "../controllers/userController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Protected route: Get logged-in user's profile
router.get("/me", protect, getCurrentUser);

export default router;
