import express from "express";

import {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
} from "../controllers/followController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Follow a user
router.post("/:id/follow", protect, followUser);

// Unfollow a user
router.delete("/:id/follow", protect, unfollowUser);

// Get a user's followers
router.get("/:id/followers", protect, getFollowers);

// Get accounts a user follows
router.get("/:id/following", protect, getFollowing);

export default router;
