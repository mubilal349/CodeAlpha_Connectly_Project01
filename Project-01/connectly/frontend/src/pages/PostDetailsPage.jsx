import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  LoaderCircle,
  MessageCircle,
} from "lucide-react";

import PostCard from "../components/feed/PostCard";
import { getPostById } from "../services/postService";

function PostDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchPost = async () => {
      setLoading(true);
      setError("");
      setPost(null);

      try {
        const response = await getPostById(id);

        if (!isMounted) return;

        if (!response.success || !response.post) {
          setError("This post could not be found.");
          return;
        }

        setPost(response.post);
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load this post.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPost();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handlePostDeleted = () => {
    navigate("/feed", { replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft size={19} />
        </button>

        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
            Post Details
          </h1>

          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            View the post and join the conversation.
          </p>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900">
          <LoaderCircle size={34} className="animate-spin text-blue-600" />

          <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">
            Loading post...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/50 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-500/10">
            <AlertCircle size={26} />
          </div>

          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            Unable to load post
          </h2>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {error}
          </p>

          <button
            type="button"
            onClick={() => navigate("/feed")}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Back to Feed
          </button>
        </div>
      )}

      {/* Post */}
      {!loading && post && (
        <>
          <PostCard post={post} onPostDeleted={handlePostDeleted} />

          <div className="flex items-center justify-center gap-2 py-2 text-xs text-slate-400">
            <MessageCircle size={14} />
            You're viewing an individual Connectly post.
          </div>
        </>
      )}
    </div>
  );
}

export default PostDetailsPage;
