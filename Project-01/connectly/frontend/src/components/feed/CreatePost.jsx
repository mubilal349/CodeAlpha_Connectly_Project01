import { useRef, useState } from "react";
import { ImagePlus, Send, X, UserRound, LoaderCircle } from "lucide-react";

import { createPost } from "../../services/postService";

function CreatePost({ onPostCreated }) {
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB.");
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

    if (!content.trim() && !image) {
      return;
    }

    // Image uploads will be connected through Cloudinary next.
    if (image) {
      setError(
        "Image publishing is not connected yet. Please remove the image and publish your text post for now.",
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await createPost({
        content: content.trim(),
        image: "",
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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <form onSubmit={handleSubmit}>
        <div className="flex gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <UserRound size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="What's happening in your world?"
              maxLength={2000}
              rows={3}
              disabled={loading}
              className="w-full resize-none rounded-xl bg-slate-50 p-3 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/30 disabled:opacity-60 dark:bg-slate-800 dark:text-white"
            />

            <div className="mt-2 text-right text-xs text-slate-400">
              {content.length}/2000
            </div>
          </div>
        </div>

        {imagePreview && (
          <div className="relative mt-4 overflow-hidden rounded-xl">
            <img
              src={imagePreview}
              alt="Selected post preview"
              className="max-h-80 w-full rounded-xl object-cover"
            />

            <button
              type="button"
              onClick={removeImage}
              aria-label="Remove image"
              className="absolute right-3 top-3 rounded-full bg-slate-950/75 p-2 text-white transition hover:bg-red-600"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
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
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-blue-600 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400"
            >
              <ImagePlus size={19} />
              <span>Photo</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || (!content.trim() && !image)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Send size={16} />
                Publish
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreatePost;
