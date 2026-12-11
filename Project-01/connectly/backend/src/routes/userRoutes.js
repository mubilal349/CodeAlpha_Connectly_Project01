import express from "express";

import {
  getCurrentUser,
  getUserProfile,
  updateUserProfile,
  uploadAvatar,
  searchUsers,
} from "../controllers/userController.js";

import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Get public user profile
router.get("/me", protect, getCurrentUser);

router.put("/profile", protect, updateUserProfile);

router.post("/avatar", protect, upload.single("avatar"), uploadAvatar);

// Search and discover users
router.get("/search", protect, searchUsers);

router.get("/:userId", getUserProfile);
export default router;
