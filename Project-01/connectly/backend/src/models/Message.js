import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["image", "file"],
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      default: "",
    },
    originalName: {
      type: String,
      default: "",
    },
    mimeType: {
      type: String,
      default: "",
    },
    size: {
      type: Number,
      default: 0,
    },
    format: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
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

    attachments: {
      type: [attachmentSchema],
      default: [],
      validate: {
        validator: (attachments) => attachments.length <= 5,
        message: "A message cannot contain more than 5 attachments.",
      },
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },

    // When the sender edits the message.
    editedAt: {
      type: Date,
      default: null,
    },

    // Users who have deleted this message from their own inbox.
    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // Soft deletion for both participants.
    isDeletedForEveryone: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// A message must contain text or at least one attachment,
// unless it has been deleted for everyone.
messageSchema.pre("validate", function () {
  if (
    !this.isDeletedForEveryone &&
    !this.content?.trim() &&
    (!this.attachments || this.attachments.length === 0)
  ) {
    this.invalidate("content", "A message must contain text or an attachment.");
  }
});

// Conversation message retrieval.
messageSchema.index({ conversation: 1, createdAt: 1 });

// Unread message retrieval.
messageSchema.index({ conversation: 1, sender: 1, isRead: 1 });

// Per-user deletion lookup.
messageSchema.index({ deletedFor: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
