import express from "express";

import {
  createComment,
  getCommentsByPost,
  updateComment,
  deleteComment,
} from "../controllers/commentController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Create a comment
router.post("/:postId", protect, createComment);

// Get comments for a post
router.get("/:postId", getCommentsByPost);

// Update a comment
router.put("/edit/:commentId", protect, updateComment);

// Delete a comment
router.delete("/:commentId", protect, deleteComment);

export default router;
