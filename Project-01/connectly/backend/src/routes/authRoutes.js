import express from "express";

import {
  registerUser,
  loginUser,
  changePassword,
} from "../controllers/authController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Public authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected authentication routes
router.patch("/change-password", protect, changePassword);

export default router;
