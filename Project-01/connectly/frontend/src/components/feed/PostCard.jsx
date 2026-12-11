import { useCallback, useEffect, useState } from "react";
import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  UserRound,
  Bookmark,
  Trash2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { likePost, unlikePost, deletePost } from "../../services/postService";
import CommentsSection from "./CommentsSection";

function PostCard({ post, onPostDeleted }) {
  const { user } = useAuth();

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes?.length || 0);
  const [isLiking, setIsLiking] = useState(false);
  const [likeError, setLikeError] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  const [isCommentsOpen, setIsCommentsOpen] = useState(true);
  const [commentsCount, setCommentsCount] = useState(
    post.comments?.length || post.commentsCount || 0,
  );

  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const authorName = post.author?.fullName || "Connectly User";
  const username = post.author?.username || "connectly_user";
  const avatar = post.author?.avatar;
  const postImage = post.image;

  const isOwnPost = String(post.author?._id) === String(user?._id);

  useEffect(() => {
    const likes = post.likes || [];

    const alreadyLiked = likes.some((like) => {
      const likedUserId = like?._id || like;
      return String(likedUserId) === String(user?._id);
    });

    setIsLiked(alreadyLiked);
    setLikesCount(likes.length);
  }, [post._id, post.likes, user?._id]);

  const handleLike = async () => {
    if (isLiking) return;

    setIsLiking(true);
    setLikeError("");

    try {
      if (isLiked) {
        await unlikePost(post._id);
        setIsLiked(false);
        setLikesCount((count) => Math.max(0, count - 1));
      } else {
        await likePost(post._id);
        setIsLiked(true);
        setLikesCount((count) => count + 1);
      }
    } catch (error) {
      console.error("Unable to update post like:", error);
      setLikeError(error.message || "Unable to update like. Please try again.");
    } finally {
      setIsLiking(false);
    }
  };

  const handleCommentsCountChange = useCallback((count) => {
    setCommentsCount(count);
  }, []);

  const handleDeletePost = async () => {
    if (!isOwnPost || isDeleting) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this post? This action cannot be undone.",
    );

    if (!confirmed) return;

    setIsDeleting(true);
    setDeleteError("");
    setShowMenu(false);

    try {
      await deletePost(post._id);
      onPostDeleted?.(post._id);
    } catch (error) {
      console.error("Unable to delete post:", error);
      setDeleteError(
        error.message || "Unable to delete post. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/posts/${post._id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Post by ${authorName}`,
          text: post.content || "Check out this post on Connectly!",
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        alert("Post link copied!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Unable to share post:", error);
      }
    }
  };

  const formattedDate = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Recently";

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Post Header */}
      <div className="flex items-center justify-between p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          {avatar ? (
            <img
              src={avatar}
              alt={authorName}
              className="h-11 w-11 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <UserRound size={22} />
            </div>
          )}

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {authorName}
            </h3>

            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              @{username} · {formattedDate}
            </p>
          </div>
        </div>

        {/* Post Options */}
        <div className="relative">
          <button
            type="button"
            aria-label="More post options"
            aria-expanded={showMenu}
            onClick={() => setShowMenu((current) => !current)}
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <MoreHorizontal size={21} />
          </button>

          {showMenu && isOwnPost && (
            <div className="absolute right-0 top-full z-20 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={handleDeletePost}
                disabled={isDeleting}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <Trash2 size={17} />
                Delete Post
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Post Content */}
      {post.content && (
        <div className="px-4 pb-4 sm:px-5">
          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
            {post.content}
          </p>
        </div>
      )}

      {/* Post Image */}
      {postImage && (
        <div className="bg-slate-100 dark:bg-slate-800">
          <img
            src={postImage}
            alt="Post attachment"
            className="max-h-[500px] w-full object-contain"
          />
        </div>
      )}

      {/* Engagement Counts */}
      <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-500 dark:text-slate-400 sm:px-5">
        <span>{likesCount} likes</span>
        <span>{commentsCount} comments</span>
      </div>

      {/* Post Actions */}
      <div className="mx-4 flex items-center justify-between border-t border-slate-100 py-2 dark:border-slate-800 sm:mx-5">
        <button
          type="button"
          onClick={handleLike}
          disabled={isLiking}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-slate-800 ${
            isLiked ? "text-red-500" : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Heart size={19} fill={isLiked ? "currentColor" : "none"} />
          {isLiking ? "Please wait..." : "Like"}
        </button>

        <button
          type="button"
          onClick={() => setIsCommentsOpen((current) => !current)}
          aria-expanded={isCommentsOpen}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
            isCommentsOpen
              ? "text-blue-600 dark:text-blue-400"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <MessageCircle size={19} />
          Comment
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Share2 size={19} />
          Share
        </button>

        <button
          type="button"
          onClick={() => setIsSaved((current) => !current)}
          aria-label={isSaved ? "Remove bookmark" : "Save post"}
          className={`hidden rounded-lg p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:block ${
            isSaved ? "text-blue-600" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <Bookmark size={19} fill={isSaved ? "currentColor" : "none"} />
        </button>
      </div>

      {/* Errors */}
      {likeError && (
        <p className="px-5 pb-3 text-xs text-red-500">{likeError}</p>
      )}

      {deleteError && (
        <p className="px-5 pb-3 text-xs text-red-500">{deleteError}</p>
      )}

      {isDeleting && (
        <p className="px-5 pb-3 text-xs text-slate-500">Deleting post...</p>
      )}

      {/* Comments Section */}
      <CommentsSection
        postId={post._id}
        isOpen={isCommentsOpen}
        onCommentsCountChange={handleCommentsCountChange}
      />
    </article>
  );
}

export default PostCard;
