import Post from "../models/Post.js";

// Create a new post
export const createPost = async (req, res) => {
  try {
    const { content, image } = req.body;

    if ((!content || !content.trim()) && (!image || !image.trim())) {
      return res.status(400).json({
        success: false,
        message: "A post must contain text or an image.",
      });
    }

    const post = await Post.create({
      content: content?.trim() || "",
      image: image?.trim() || "",
      author: req.user._id,
    });

    const populatedPost = await Post.findById(post._id).populate(
      "author",
      "username fullName avatar",
    );

    return res.status(201).json({
      success: true,
      message: "Post created successfully!",
      post: populatedPost,
    });
  } catch (error) {
    console.error("Create Post Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while creating post.",
    });
  }
};
