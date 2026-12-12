import { useRef, useState } from "react";

import {
  ImagePlus,
  Send,
  X,
  UserRound,
  LoaderCircle,
  Image as ImageIcon,
  Smile,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { createPost } from "../../services/postService";

function CreatePost({ onPostCreated }) {
  const { user } = useAuth();

  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);

  const displayName = user?.fullName || user?.username || "Connectly User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB.");
      event.target.value = "";
      return;
    }

    setError("");

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImage(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!content.trim() && !image) return;

    try {
      setLoading(true);
      setError("");

      const response = await createPost({
        content: content.trim(),
        image,
      });

      if (!response.success) {
        throw new Error(response.message || "Unable to publish post.");
      }

      setContent("");
      removeImage();

      if (onPostCreated) {
        await onPostCreated();
      }
    } catch (err) {
      console.error("Create Post Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Something went wrong while publishing your post.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Composer Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Sparkles size={18} />
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Create a Post
            </h3>
            <p className="text-xs text-slate-400">
              Share something with your community
            </p>
          </div>
        </div>

        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          Community
        </span>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5">
        {/* User and Text Input */}
        <div className="flex gap-3">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={displayName}
              className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-extrabold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              {initials || <UserRound size={20} />}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="mb-2 truncate text-sm font-bold text-slate-900 dark:text-white">
              {displayName}
            </p>

            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="What's on your mind? Share your thoughts..."
              maxLength={2000}
              rows={3}
              disabled={loading}
              className="min-h-[110px] w-full resize-y rounded-xl border border-transparent bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:bg-slate-800/70 dark:text-white dark:focus:border-blue-500/50 dark:focus:bg-slate-800"
            />

            <div className="mt-2 flex items-center justify-between">
              <p className="text-[11px] text-slate-400">
                What's happening in your world?
              </p>

              <span
                className={`text-xs font-medium ${
                  content.length >= 1900 ? "text-amber-500" : "text-slate-400"
                }`}
              >
                {content.length}/2000
              </span>
            </div>
          </div>
        </div>

        {/* Image Preview */}
        {imagePreview && (
          <div className="relative mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-slate-700">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <ImageIcon size={15} className="text-blue-500" />
                Image Preview
              </div>

              <button
                type="button"
                onClick={removeImage}
                disabled={loading}
                aria-label="Remove selected image"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
              >
                <X size={17} />
              </button>
            </div>

            <img
              src={imagePreview}
              alt="Selected post preview"
              className="max-h-[400px] w-full object-contain"
            />
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />

            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Composer Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              disabled={loading}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500/30 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
            >
              <ImagePlus size={18} />
              Photo
            </button>

            <span className="hidden text-xs text-slate-400 sm:inline">
              JPG, PNG or WEBP · Max 5MB
            </span>
          </div>

          <button
            type="submit"
            disabled={loading || (!content.trim() && !image)}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 hover:shadow-blue-600/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Send size={16} />
                Publish Post
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreatePost;
