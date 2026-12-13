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
      required: true,
      trim: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      required: true,
      min: 1,
    },

    format: {
      type: String,
      default: "",
    },
  },
  {
    _id: false,
  },
);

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

    attachments: {
      type: [attachmentSchema],
      default: [],
      validate: {
        validator: function (attachments) {
          return attachments.length <= 5;
        },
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
  },
  {
    timestamps: true,
  },
);

// A message must contain text or at least one attachment.
messageSchema.pre("validate", function () {
  const hasText = Boolean(this.content?.trim());
  const hasAttachments =
    Array.isArray(this.attachments) && this.attachments.length > 0;

  if (!hasText && !hasAttachments) {
    this.invalidate(
      "content",
      "A message must contain text or at least one attachment.",
    );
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
