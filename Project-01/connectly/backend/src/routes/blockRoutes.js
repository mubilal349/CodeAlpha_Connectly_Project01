import express from "express";

import {
  blockUser,
  unblockUser,
  getBlockedUsers,
} from "../controllers/blockController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all accounts blocked by the logged-in user
router.get("/", protect, getBlockedUsers);

// Block a user
router.post("/:userId", protect, blockUser);

// Unblock a user
router.delete("/:userId", protect, unblockUser);

export default router;
