import { useCallback, useEffect, useRef, useState } from "react";

import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  UserRound,
  Bookmark,
  Trash2,
  Pencil,
  X,
  Check,
  ImagePlus,
  CalendarDays,
  LoaderCircle,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
  likePost,
  unlikePost,
  updatePost,
  deletePost,
} from "../../services/postService";

import { savePost, unsavePost } from "../../services/savedPostService";

import CommentsSection from "./CommentsSection";

function PostCard({ post, onPostDeleted, onPostUnsaved }) {
  const { user } = useAuth();
  const imageInputRef = useRef(null);

  // Like states
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes?.length || 0);
  const [isLiking, setIsLiking] = useState(false);
  const [likeError, setLikeError] = useState("");

  // Bookmark state

  const [isSaved, setIsSaved] = useState(Boolean(post.isSaved));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content || "");
  const [displayedContent, setDisplayedContent] = useState(post.content || "");
  const [displayedImage, setDisplayedImage] = useState(post.image || "");
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState("");

  // Comment states
  const [isCommentsOpen, setIsCommentsOpen] = useState(true);
  const [commentsCount, setCommentsCount] = useState(
    post.comments?.length || post.commentsCount || 0,
  );

  // Menu and delete states
  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Post information
  const authorName = post.author?.fullName || "Connectly User";
  const username = post.author?.username || "connectly_user";
  const avatar = post.author?.avatar;

  const isOwnPost = String(post.author?._id) === String(user?._id);

  const initials = authorName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  // Synchronize updated post information
  useEffect(() => {
    setDisplayedContent(post.content || "");
    setEditedContent(post.content || "");
    setDisplayedImage(post.image || "");
  }, [post.content, post.image]);

  // Synchronize saved status when post data changes
  useEffect(() => {
    setIsSaved(Boolean(post.isSaved));
  }, [post._id, post.isSaved]);

  // Clean up temporary image preview URLs
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Synchronize likes
  useEffect(() => {
    const likes = post.likes || [];

    const alreadyLiked = likes.some((like) => {
      const likedUserId = like?._id || like;
      return String(likedUserId) === String(user?._id);
    });

    setIsLiked(alreadyLiked);
    setLikesCount(likes.length);
  }, [post._id, post.likes, user?._id]);

  // Like or unlike a post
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

  // Save or unsave a post
  const handleSavePost = async () => {
    if (isSaving) return;

    setIsSaving(true);
    setSaveError("");

    try {
      if (isSaved) {
        await unsavePost(post._id);
        setIsSaved(false);
        onPostUnsaved?.(post._id);
      } else {
        await savePost(post._id);
        setIsSaved(true);
      }
    } catch (error) {
      console.error("Unable to update saved post:", error);

      setSaveError(
        error.message || "Unable to update bookmark. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Start editing
  const handleStartEditing = () => {
    setEditedContent(displayedContent);
    setSelectedImage(null);
    setImagePreview("");
    setRemoveExistingImage(false);
    setEditError("");
    setIsEditing(true);
    setShowMenu(false);
  };

  // Select a replacement image
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setEditError("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setEditError("Image size cannot exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveExistingImage(false);
    setEditError("");

    event.target.value = "";
  };

  // Remove selected or existing image
  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImagePreview("");
    setRemoveExistingImage(true);
    setEditError("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  // Save post changes
  const handleUpdatePost = async (event) => {
    event.preventDefault();

    if (!isOwnPost || isUpdating) return;

    const willHaveImage =
      Boolean(selectedImage) || Boolean(displayedImage && !removeExistingImage);

    if (!editedContent.trim() && !willHaveImage) {
      setEditError("A post must contain text or an image.");
      return;
    }

    setIsUpdating(true);
    setEditError("");

    try {
      const updateData = {
        content: editedContent.trim(),
      };

      if (selectedImage) {
        updateData.image = selectedImage;
      } else if (removeExistingImage) {
        updateData.removeImage = true;
      }

      const response = await updatePost(post._id, updateData);
      const updatedPost = response.post;

      setDisplayedContent(updatedPost?.content ?? editedContent.trim());
      setEditedContent(updatedPost?.content ?? editedContent.trim());
      setDisplayedImage(updatedPost?.image || "");

      setSelectedImage(null);
      setImagePreview("");
      setRemoveExistingImage(false);
      setIsEditing(false);
    } catch (error) {
      console.error("Unable to update post:", error);
      setEditError(error.message || "Unable to update post. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  // Cancel editing
  const handleCancelEditing = () => {
    setEditedContent(displayedContent);
    setSelectedImage(null);
    setImagePreview("");
    setRemoveExistingImage(false);
    setEditError("");
    setIsEditing(false);
  };

  // Update comment count
  const handleCommentsCountChange = useCallback((count) => {
    setCommentsCount(count);
  }, []);

  // Delete post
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

  // Share post
  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/posts/${post._id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Post by ${authorName}`,
          text: displayedContent || "Check out this post on Connectly!",
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        alert("Post link copied!");
      } else {
        alert("Sharing is not supported in this browser.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Unable to share post:", error);
      }
    }
  };

  // Format post date
  const formattedDate = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Recently";

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:border-blue-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      {/* Post Header */}
      <div className="flex items-center justify-between gap-3 px-4 pt-5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {avatar ? (
            <img
              src={avatar}
              alt={authorName}
              className="h-12 w-12 shrink-0 rounded-full border-2 border-white object-cover shadow-sm dark:border-slate-800"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-sm">
              {initials || <UserRound size={21} />}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {authorName}
              </h3>

              {isOwnPost && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  YOU
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>@{username}</span>
              <span>·</span>
              <CalendarDays size={12} />
              <span>{formattedDate}</span>
            </div>
          </div>
        </div>

        {/* Post Menu */}
        {isOwnPost && (
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="More post options"
              aria-expanded={showMenu}
              onClick={() => setShowMenu((current) => !current)}
              className="rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <MoreHorizontal size={21} />
            </button>

            {showMenu && (
              <>
                <button
                  type="button"
                  aria-label="Close post menu"
                  onClick={() => setShowMenu(false)}
                  className="fixed inset-0 z-10 cursor-default"
                />

                <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={handleStartEditing}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Pencil size={16} />
                    Edit post
                  </button>

                  <button
                    type="button"
                    onClick={handleDeletePost}
                    disabled={isDeleting}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/10"
                  >
                    <Trash2 size={16} />
                    Delete post
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Post Content / Edit Form */}
      {isEditing ? (
        <form
          onSubmit={handleUpdatePost}
          className="mx-4 mt-4 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-500/20 dark:bg-blue-500/5 sm:mx-5 sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Edit your post
              </h4>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Make changes to your post.
              </p>
            </div>

            <span className="rounded-lg bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              Editing
            </span>
          </div>

          <textarea
            value={editedContent}
            onChange={(event) => setEditedContent(event.target.value)}
            maxLength={2000}
            rows={4}
            autoFocus
            disabled={isUpdating}
            placeholder="What's on your mind?"
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
          />

          <div className="mt-1.5 text-right text-xs text-slate-400">
            {editedContent.length}/2000 characters
          </div>

          {/* Image Editor */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h5 className="text-sm font-semibold text-slate-800 dark:text-white">
                  Post image
                </h5>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Add, replace or remove your image.
                </p>
              </div>

              <ImageIcon
                size={19}
                className="text-blue-600 dark:text-blue-400"
              />
            </div>

            {(imagePreview || (displayedImage && !removeExistingImage)) && (
              <div className="relative mb-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                <img
                  src={imagePreview || displayedImage}
                  alt="Post image preview"
                  className="max-h-72 w-full object-contain"
                />

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isUpdating}
                  aria-label="Remove post image"
                  className="absolute right-2 top-2 flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-red-700 disabled:opacity-50"
                >
                  <X size={14} />
                  Remove
                </button>

                {imagePreview && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white shadow">
                    New image preview
                  </span>
                )}
              </div>
            )}

            {!imagePreview && removeExistingImage && (
              <div className="mb-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center dark:border-slate-700 dark:bg-slate-800/60">
                <ImagePlus size={27} className="mb-2 text-slate-400" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Image removed
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  You can still choose another image.
                </p>
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20">
              <ImagePlus size={17} />
              {selectedImage
                ? "Choose another image"
                : displayedImage && !removeExistingImage
                  ? "Replace image"
                  : "Upload an image"}

              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                disabled={isUpdating}
                className="hidden"
              />
            </label>

            <p className="mt-2 text-center text-xs text-slate-400">
              JPG, PNG or WEBP · Maximum 5 MB
            </p>
          </div>

          {editError && (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
              {editError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelEditing}
              disabled={isUpdating}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <X size={16} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={isUpdating}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUpdating ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check size={16} />
                  Save changes
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Post Text */}
          {displayedContent && (
            <div className="px-4 pb-4 pt-4 sm:px-5">
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
                {displayedContent}
              </p>
            </div>
          )}

          {/* Post Image */}
          {displayedImage && (
            <div className="mt-1 overflow-hidden border-y border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
              <img
                src={displayedImage}
                alt="Post attachment"
                className="max-h-[520px] w-full object-contain"
                loading="lazy"
              />
            </div>
          )}
        </>
      )}

      {/* Engagement Summary */}
      <div className="flex items-center justify-between px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 sm:px-5">
        <div className="flex items-center gap-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-500/10">
            <Heart size={11} fill="currentColor" />
          </span>
          <span>
            {likesCount} {likesCount === 1 ? "like" : "likes"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsCommentsOpen((current) => !current)}
          className="transition hover:text-blue-600 dark:hover:text-blue-400"
        >
          {commentsCount} {commentsCount === 1 ? "comment" : "comments"}
        </button>
      </div>

      {/* Post Actions */}
      <div className="mx-4 flex items-center justify-between gap-1 border-t border-slate-100 py-2 dark:border-slate-800 sm:mx-5">
        <button
          type="button"
          onClick={handleLike}
          disabled={isLiking}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-slate-800 ${
            isLiked ? "text-red-500" : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Heart size={18} fill={isLiked ? "currentColor" : "none"} />
          <span>{isLiking ? "Please wait..." : "Like"}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCommentsOpen((current) => !current)}
          aria-expanded={isCommentsOpen}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
            isCommentsOpen
              ? "text-blue-600 dark:text-blue-400"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <MessageCircle size={18} />
          Comment
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Share2 size={18} />
          Share
        </button>

        <button
          type="button"
          onClick={handleSavePost}
          disabled={isSaving}
          aria-label={isSaved ? "Remove bookmark" : "Save post"}
          aria-pressed={isSaved}
          title={isSaved ? "Remove from saved posts" : "Save post"}
          className={`hidden rounded-xl p-3 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 sm:block ${
            isSaved
              ? "text-blue-600 dark:text-blue-400"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {isSaving ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} />
          )}
        </button>
      </div>

      {/* Error Messages */}
      {likeError && (
        <p className="mx-5 mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {likeError}
        </p>
      )}

      {saveError && (
        <p className="mx-5 mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {saveError}
        </p>
      )}

      {editError && !isEditing && (
        <p className="mx-5 mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {editError}
        </p>
      )}

      {deleteError && (
        <p className="mx-5 mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {deleteError}
        </p>
      )}

      {isDeleting && (
        <p className="mx-5 mb-3 flex items-center gap-2 text-xs text-slate-500">
          <LoaderCircle size={14} className="animate-spin" />
          Deleting post...
        </p>
      )}

      {/* Comments */}
      <CommentsSection
        postId={post._id}
        isOpen={isCommentsOpen}
        onCommentsCountChange={handleCommentsCountChange}
      />
    </article>
  );
}

export default PostCard;
