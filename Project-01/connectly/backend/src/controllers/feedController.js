import Post from "../models/Post.js";

// Get personalized paginated posts feed
export const getFeed = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
    );

    const skip = (page - 1) * limit;

    // Include the logged-in user and users they follow.
    const followingIds = req.user.following || [];

    const feedUserIds = [req.user._id, ...followingIds];

    // Fetch posts only from relevant users.
    const [posts, totalPosts] = await Promise.all([
      Post.find({
        author: { $in: feedUserIds },
      })
        .populate("author", "username fullName avatar")
        .populate("likes", "username fullName avatar")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),

      Post.countDocuments({
        author: { $in: feedUserIds },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Personalized feed fetched successfully!",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalPosts / limit),
        totalPosts,
        limit,
        hasNextPage: skip + posts.length < totalPosts,
        hasPreviousPage: page > 1,
      },
      posts,
    });
  } catch (error) {
    console.error("Get Feed Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching feed.",
    });
  }
};
