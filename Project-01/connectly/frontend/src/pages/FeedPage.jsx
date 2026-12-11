import { useState } from "react";
import { Users } from "lucide-react";

import CreatePost from "../components/feed/CreatePost";
import PostCard from "../components/feed/PostCard";

function FeedPage() {
  // Temporary sample data.
  // We'll replace this with real backend data next.
  const [posts] = useState([
    {
      _id: "post-1",
      author: {
        fullName: "Alex Morgan",
        username: "alexmorgan",
        avatar: "",
      },
      content:
        "Excited to share my latest project! I've been working on improving my full-stack development skills. Looking forward to connecting with more developers here!",
      image: "",
      likesCount: 24,
      commentsCount: 8,
      createdAt: new Date().toISOString(),
    },
    {
      _id: "post-2",
      author: {
        fullName: "Sarah Johnson",
        username: "sarahjohnson",
        avatar: "",
      },
      content:
        "Consistency is the key to becoming a better developer. Keep learning, keep building, and never stop improving. 🚀",
      image: "",
      likesCount: 42,
      commentsCount: 12,
      createdAt: new Date().toISOString(),
    },
    {
      _id: "post-3",
      author: {
        fullName: "David Wilson",
        username: "davidwilson",
        avatar: "",
      },
      content:
        "Just completed another milestone in my development journey. Building real-world projects teaches you more than tutorials ever could!",
      image: "",
      likesCount: 17,
      commentsCount: 4,
      createdAt: new Date().toISOString(),
    },
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      {/* Feed Heading */}
      <div>
        <div className="flex items-center gap-2">
          <Users className="text-blue-600 dark:text-blue-400" size={25} />

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Your Feed
          </h1>
        </div>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          See what's happening in your community.
        </p>
      </div>

      {/* Create Post */}
      <CreatePost />

      {/* Posts */}
      <div className="space-y-5">
        {posts.length > 0 ? (
          posts.map((post) => <PostCard key={post._id} post={post} />)
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <Users size={38} className="mx-auto text-slate-400" />

            <h2 className="mt-4 font-semibold text-slate-900 dark:text-white">
              Your feed is empty
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Follow people and connect with your community to see their posts.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default FeedPage;
