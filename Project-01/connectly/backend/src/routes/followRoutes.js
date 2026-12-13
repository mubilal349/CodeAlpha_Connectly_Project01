import express from "express";

import {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getReceivedFollowRequests,
  getSentFollowRequests,
  acceptFollowRequest,
  rejectFollowRequest,
  cancelFollowRequest,
} from "../controllers/followController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Follow and unfollow users
router.post("/:id/follow", protect, followUser);
router.delete("/:id/follow", protect, unfollowUser);

// Get followers and following
router.get("/:id/followers", protect, getFollowers);
router.get("/:id/following", protect, getFollowing);

// Follow requests
router.get("/requests/received", protect, getReceivedFollowRequests);
router.get("/requests/sent", protect, getSentFollowRequests);

router.put("/requests/:requestId/accept", protect, acceptFollowRequest);
router.put("/requests/:requestId/reject", protect, rejectFollowRequest);

router.delete("/requests/:requestId", protect, cancelFollowRequest);

export default router;
