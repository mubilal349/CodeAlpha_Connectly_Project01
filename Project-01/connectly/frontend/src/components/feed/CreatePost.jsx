import { useRef, useState } from "react";
import { ImagePlus, Send, X, UserRound } from "lucide-react";

function CreatePost() {
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const fileInputRef = useRef(null);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5MB.");
      return;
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

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!content.trim() && !image) {
      return;
    }

    // Backend integration will be added later.
    console.log("Post content:", content);
    console.log("Post image:", image);

    setContent("");
    removeImage();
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
              className="w-full resize-none rounded-xl bg-slate-50 p-3 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/30 dark:bg-slate-800 dark:text-white"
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

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400"
            >
              <ImagePlus size={19} />
              <span>Photo</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!content.trim() && !image}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={16} />
            Publish
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreatePost;
