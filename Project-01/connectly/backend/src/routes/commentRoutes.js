import express from "express";

import {
  createComment,
  getCommentsByPost,
} from "../controllers/commentController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Create comment
router.post("/:postId", protect, createComment);

// Get comments for a post
router.get("/:postId", getCommentsByPost);

export default router;
