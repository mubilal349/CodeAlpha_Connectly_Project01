import express from "express";

import {
  getCurrentUser,
  getUserProfile,
  updateUserProfile,
} from "../controllers/userController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Get logged-in user
router.get("/me", protect, getCurrentUser);

// Get public user profile
router.get("/:userId", getUserProfile);

router.put("/profile", protect, updateUserProfile);

export default router;
