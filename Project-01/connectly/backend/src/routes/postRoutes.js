import express from "express";

import {
  createPost,
  getAllPosts,
  getPostById,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  savePost,
  unsavePost,
  getSavedPosts,
} from "../controllers/postController.js";

import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import optionalAuth from "../middleware/optionalAuthMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", optionalAuth, getAllPosts);

// Protected saved-post routes
router.get("/saved", protect, getSavedPosts);
router.post("/:id/save", protect, savePost);
router.delete("/:id/save", protect, unsavePost);

// Public single-post route
router.get("/:id", optionalAuth, getPostById);

// Protected post routes
router.post("/", protect, upload.single("image"), createPost);
router.put("/:id", protect, upload.single("image"), updatePost);
router.delete("/:id", protect, deletePost);

router.post("/:id/like", protect, likePost);
router.delete("/:id/like", protect, unlikePost);

export default router;
