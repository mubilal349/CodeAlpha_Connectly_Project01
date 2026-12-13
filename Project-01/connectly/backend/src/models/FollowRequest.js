import mongoose from "mongoose";

const followRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

// Prevent duplicate pending requests.
followRequestSchema.index(
  { sender: 1, recipient: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  },
);

followRequestSchema.index({
  recipient: 1,
  status: 1,
  createdAt: -1,
});

followRequestSchema.index({
  sender: 1,
  status: 1,
  createdAt: -1,
});

const FollowRequest = mongoose.model("FollowRequest", followRequestSchema);

export default FollowRequest;
