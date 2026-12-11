import express from "express";
import { getFeed } from "../controllers/feedController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Get authenticated user's feed
router.get("/", protect, getFeed);

export default router;
