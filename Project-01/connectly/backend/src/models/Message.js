import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    content: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// A message must contain text.
messageSchema.pre("validate", function () {
  if (!this.content?.trim()) {
    this.invalidate("content", "Message content cannot be empty.");
  }
});

// Retrieve conversation messages in chronological order.
messageSchema.index({ conversation: 1, createdAt: -1 });

// Efficiently retrieve unread messages from a sender.
messageSchema.index({
  conversation: 1,
  sender: 1,
  isRead: 1,
});

const Message = mongoose.model("Message", messageSchema);

export default Message;
