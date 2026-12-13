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
import { uploadChatAttachments } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// All messaging routes require authentication.
router.use(protect);

// Get all conversations for the logged-in user.
router.get("/conversations", getConversations);

// Start or retrieve a conversation.
router.post("/conversations/:userId", createOrGetConversation);

// Get messages from a conversation.
router.get("/:conversationId", getMessages);

// Send text, attachments, or both.
router.post(
  "/:conversationId",
  uploadChatAttachments.array("attachments", 5),
  sendMessage,
);

// Mark incoming messages as read.
router.patch("/:conversationId/read", markMessagesAsRead);

// Delete a message.
router.delete("/message/:messageId", deleteMessage);

export default router;
