import express from "express";

import {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
  markMessagesAsRead,
  editMessage,
  deleteMessageForMe,
  deleteMessageForEveryone,
} from "../controllers/messageController.js";

import protect from "../middleware/authMiddleware.js";
import { uploadChatAttachments } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Protect all messaging routes.
router.use(protect);

// Conversations.
router.get("/conversations", getConversations);
router.post("/conversations/:userId", createOrGetConversation);

// Message retrieval and sending.
router.get("/:conversationId", getMessages);

router.post(
  "/:conversationId",
  uploadChatAttachments.array("attachments", 5),
  sendMessage,
);

// Edit a message.
router.put("/message/:messageId", editMessage);

// Delete a message for the current user.
router.delete("/message/:messageId/me", deleteMessageForMe);

// Delete a message for everyone.
router.delete("/message/:messageId/everyone", deleteMessageForEveryone);

// Read receipts.
router.patch("/:conversationId/read", markMessagesAsRead);

export default router;
