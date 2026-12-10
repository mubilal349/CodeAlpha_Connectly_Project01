import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  },
);

// A post must contain text or an image
postSchema.pre("validate", function () {
  if (!this.content && !this.image) {
    this.invalidate("content", "A post must contain text or an image.");
  }
});

const Post = mongoose.model("Post", postSchema);

export default Post;
