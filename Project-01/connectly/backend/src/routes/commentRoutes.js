import express from "express";

import {
  createComment,
  getCommentsByPost,
  updateComment,
} from "../controllers/commentController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/:postId", protect, createComment);
router.get("/:postId", getCommentsByPost);

// Update comment
router.put("/edit/:commentId", protect, updateComment);

export default router;
