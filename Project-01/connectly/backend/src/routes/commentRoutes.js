import express from "express";
import { createComment } from "../controllers/commentController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Create a comment on a post
router.post("/:postId", protect, createComment);

export default router;
