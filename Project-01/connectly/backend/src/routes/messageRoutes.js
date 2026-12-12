import express from "express";

import {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
  markMessagesAsRead,
  deleteMessage,
} from "../controllers/messageController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// All messaging routes require authentication.
router.use(protect);

// Get all conversations for the logged-in user
router.get("/conversations", getConversations);

// Start or retrieve a conversation
router.post("/conversations/:userId", createOrGetConversation);

// Get messages from a conversation
router.get("/:conversationId", getMessages);

// Send a message
router.post("/:conversationId", sendMessage);

// Mark incoming messages as read
router.patch("/:conversationId/read", markMessagesAsRead);

// Delete a message
router.delete("/message/:messageId", deleteMessage);

export default router;
