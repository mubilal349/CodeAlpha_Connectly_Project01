import { useEffect, useState } from "react";
import {
  ImagePlus,
  X,
  Upload,
  LoaderCircle,
  AlertCircle,
  Trash2,
} from "lucide-react";

import { createStory } from "../../services/storyService";

function CreateStoryModal({ isOpen, onClose, onStoryCreated }) {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  useEffect(() => {
    if (!isOpen) {
      setImage(null);
      setCaption("");
      setError("");
      setIsUploading(false);
    }
  }, [isOpen]);

  const handleImageChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Only JPG, PNG, and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(selectedFile);
    event.target.value = "";
  };

  const handleRemoveImage = () => {
    setImage(null);
    setError("");
  };

  const handleClose = () => {
    if (isUploading) return;

    setImage(null);
    setCaption("");
    setError("");
    onClose?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isUploading) return;

    if (!image) {
      setError("Please select an image for your story.");
      return;
    }

    try {
      setIsUploading(true);
      setError("");

      const formData = new FormData();
      formData.append("image", image);
      formData.append("caption", caption.trim());

      const response = await createStory(formData);

      onStoryCreated?.(response.story ?? response);

      setImage(null);
      setCaption("");
      onClose?.();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to upload your story. Please try again.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-black/65 px-4 py-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div className="flex min-h-full items-start justify-center sm:items-center">
        <div
          className="relative my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Create Story
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Share a moment with your followers.
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={isUploading}
              className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
          </div>

          {/* Scrollable Form */}
          <form
            onSubmit={handleSubmit}
            className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5"
          >
            {/* Image Preview */}
            {preview ? (
              <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
                <img
                  src={preview}
                  alt="Story preview"
                  className="max-h-[420px] w-full object-contain"
                />

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isUploading}
                  className="absolute right-3 top-3 rounded-full bg-black/65 p-2 text-white transition hover:bg-red-600 disabled:opacity-50"
                  aria-label="Remove image"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ) : (
              <label className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 transition hover:border-blue-500 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-blue-500 dark:hover:bg-blue-950/20">
                <div className="mb-4 rounded-full bg-blue-100 p-4 dark:bg-blue-500/15">
                  <ImagePlus
                    size={30}
                    className="text-blue-600 dark:text-blue-400"
                  />
                </div>

                <span className="text-base font-semibold text-gray-800 dark:text-gray-200">
                  Choose a story image
                </span>

                <span className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  JPG, PNG or WEBP · Maximum 5 MB
                </span>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                  disabled={isUploading}
                />
              </label>
            )}

            {/* Change Image */}
            {preview && (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
                <ImagePlus size={17} />
                Change Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                  disabled={isUploading}
                />
              </label>
            )}

            {/* Caption */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="story-caption"
                  className="text-sm font-semibold text-gray-800 dark:text-gray-200"
                >
                  Caption
                  <span className="ml-1 font-normal text-gray-400">
                    (Optional)
                  </span>
                </label>

                <span className="text-xs text-gray-400">
                  {caption.length}/500
                </span>
              </div>

              <textarea
                id="story-caption"
                value={caption}
                onChange={(event) =>
                  setCaption(event.target.value.slice(0, 500))
                }
                placeholder="Write something about your story..."
                rows={3}
                maxLength={500}
                disabled={isUploading}
                className="w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isUploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Uploading Story...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  Share Story
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CreateStoryModal;
