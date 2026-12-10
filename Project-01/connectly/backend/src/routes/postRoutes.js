import express from "express";
import { createPost, getAllPosts } from "../controllers/postController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Fetch all posts
router.get("/", getAllPosts);

// Create post (protected)
router.post("/", protect, createPost);

export default router;
