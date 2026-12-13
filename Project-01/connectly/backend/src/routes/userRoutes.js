import express from "express";

import {
  getCurrentUser,
  getUserProfile,
  updateUserProfile,
  updateAccountPrivacy,
  uploadAvatar,
  searchUsers,
} from "../controllers/userController.js";

import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import optionalAuth from "../middleware/optionalAuthMiddleware.js";

const router = express.Router();

// Get logged-in user's profile
router.get("/me", protect, getCurrentUser);

// Update logged-in user's profile
router.put("/profile", protect, updateUserProfile);

// Update account privacy (public/private)
router.put("/privacy", protect, updateAccountPrivacy);

// Upload or replace profile avatar
router.post("/avatar", protect, upload.single("avatar"), uploadAvatar);

// Search and discover users
router.get("/search", protect, searchUsers);

// Get public user profile
router.get("/:userId", optionalAuth, getUserProfile);

export default router;
