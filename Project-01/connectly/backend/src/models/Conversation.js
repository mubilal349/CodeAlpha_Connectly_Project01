import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      ],
      required: true,
      validate: {
        validator: (participants) =>
          participants.length === 2 &&
          new Set(participants.map(String)).size === 2,
        message: "A conversation must have exactly two unique participants.",
      },
    },

    // Prevent duplicate conversations between the same two users.
    participantKey: {
      type: String,
      unique: true,
      required: true,
      select: false,
    },

    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    lastMessageAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Generate a consistent key regardless of participant order.
conversationSchema.pre("validate", function () {
  if (this.participants?.length === 2) {
    this.participantKey = this.participants
      .map((participant) => participant.toString())
      .sort()
      .join("_");
  }
});

// Improve conversation lookup for a user.
conversationSchema.index({ participants: 1, updatedAt: -1 });

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
