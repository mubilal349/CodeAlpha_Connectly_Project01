import mongoose from "mongoose";

const storySchema = new mongoose.Schema(
  {
    image: {
      type: String,
      required: [true, "Story image is required."],
      trim: true,
      validate: {
        validator: function (value) {
          if (!value) return false;

          try {
            const url = new URL(value);

            return url.protocol === "https:" || url.protocol === "http:";
          } catch {
            return false;
          }
        },
        message: "Please provide a valid image URL.",
      },
    },

    caption: {
      type: String,
      trim: true,
      maxlength: [500, "Story caption cannot exceed 500 characters."],
      default: "",
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    viewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // Users who liked this story.
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Automatically remove expired stories.
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Efficiently retrieve active stories belonging to a user.
storySchema.index({ author: 1, expiresAt: 1 });

// Efficiently retrieve stories by likes.
storySchema.index({ likes: 1 });

const Story = mongoose.model("Story", storySchema);

export default Story;
