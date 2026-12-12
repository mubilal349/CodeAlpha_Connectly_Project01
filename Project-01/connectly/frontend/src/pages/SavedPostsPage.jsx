import { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Library,
} from "lucide-react";

import PostCard from "../components/feed/PostCard";
import { getSavedPosts } from "../services/savedPostService";

function SavedPostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSavedPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getSavedPosts();

      if (response.success) {
        setPosts(
          (response.posts || []).map((post) => ({
            ...post,
            isSaved: true,
          })),
        );
      } else {
        setError(response.message || "Unable to load saved posts.");
      }
    } catch (err) {
      console.error("Fetch Saved Posts Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your saved posts. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedPosts();
  }, [fetchSavedPosts]);

  const handlePostUnsaved = (postId) => {
    setPosts((currentPosts) =>
      currentPosts.filter((post) => post._id !== postId),
    );
  };

  const handlePostDeleted = (postId) => {
    setPosts((currentPosts) =>
      currentPosts.filter((post) => post._id !== postId),
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      {/* Page Header */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Sparkles size={14} />
              YOUR COLLECTION
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Saved Posts
            </h1>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Keep the posts you love in one place and revisit them whenever you
              want.
            </p>
          </div>

          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/20 sm:flex">
            <Bookmark size={26} />
          </div>
        </div>
      </section>

      {/* Saved Posts Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Your Collection
          </h2>

          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {posts.length} {posts.length === 1 ? "saved post" : "saved posts"}
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSavedPosts}
          disabled={loading}
          aria-label="Refresh saved posts"
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/30 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <RefreshCw
            size={27}
            className="mx-auto animate-spin text-blue-600 dark:text-blue-400"
          />

          <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
            Loading saved posts
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Fetching your collection...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <AlertCircle
            size={26}
            className="mx-auto text-red-600 dark:text-red-400"
          />

          <h3 className="mt-3 font-bold text-red-700 dark:text-red-400">
            Something went wrong
          </h3>

          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>

          <button
            type="button"
            onClick={fetchSavedPosts}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Saved Posts */}
      {!loading && !error && (
        <div className="space-y-5">
          {posts.length > 0 ? (
            posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostUnsaved={handlePostUnsaved}
                onPostDeleted={handlePostDeleted}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Library size={30} />
              </div>

              <h3 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
                Your collection is empty
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                You haven't saved any posts yet. Explore your feed and bookmark
                posts you'd like to revisit.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SavedPostsPage;
