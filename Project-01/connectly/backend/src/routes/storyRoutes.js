import express from "express";

import {
  createStory,
  getStories,
  getStoryById,
  viewStory,
  likeStory,
  unlikeStory,
  deleteStory,
} from "../controllers/storyController.js";

import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

// All story routes require authentication.

// Get all active stories
router.get("/", protect, getStories);

// Get a single story
router.get("/:id", protect, getStoryById);

// Create a story with an uploaded image
router.post("/", protect, upload.single("image"), createStory);

// Record a story view
router.post("/:id/view", protect, viewStory);

// Like a story
router.post("/:id/like", protect, likeStory);

// Unlike a story
router.delete("/:id/like", protect, unlikeStory);

// Delete your own story
router.delete("/:id", protect, deleteStory);

export default router;
