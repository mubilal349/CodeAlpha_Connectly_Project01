import { useEffect, useState } from "react";
import { Users, RefreshCw } from "lucide-react";

import CreatePost from "../components/feed/CreatePost";
import PostCard from "../components/feed/PostCard";
import { getAllPosts } from "../services/postService";

function FeedPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllPosts();

      if (response.success) {
        setPosts(response.posts || []);
      } else {
        setError(response.message || "Unable to load posts.");
      }
    } catch (err) {
      console.error("Fetch Posts Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to connect to the server. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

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
      <CreatePost onPostCreated={fetchPosts} />

      {/* Loading State */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <RefreshCw size={30} className="mx-auto animate-spin text-blue-600" />

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Loading your feed...
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>

          <button
            type="button"
            onClick={fetchPosts}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Posts */}
      {!loading && !error && (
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
                Be the first to share something with your community.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default FeedPage;
