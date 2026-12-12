import { useEffect, useState } from "react";

import {
  X,
  UserRound,
  AtSign,
  FileText,
  Save,
  LoaderCircle,
  Sparkles,
} from "lucide-react";

function EditProfileModal({ isOpen, user, onClose, onSave, isSaving = false }) {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    bio: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen && user) {
      setFormData({
        fullName: user.fullName || "",
        username: user.username || "",
        bio: user.bio || "",
      });

      setErrors({});
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
      submit: "",
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    } else if (formData.fullName.trim().length > 50) {
      newErrors.fullName = "Full name cannot exceed 50 characters.";
    }

    const normalizedUsername = formData.username.trim().toLowerCase();

    if (!normalizedUsername) {
      newErrors.username = "Username is required.";
    } else if (!/^[a-z0-9_]{3,20}$/.test(normalizedUsername)) {
      newErrors.username = "Use 3–20 letters, numbers, or underscores.";
    }

    if (formData.bio.length > 160) {
      newErrors.bio = "Bio cannot exceed 160 characters.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSaving || !validateForm()) return;

    try {
      await onSave?.({
        fullName: formData.fullName.trim(),
        username: formData.username.trim().toLowerCase(),
        bio: formData.bio.trim(),
      });
    } catch (error) {
      setErrors({
        submit: error.message || "Unable to update your profile.",
      });
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Sparkles size={21} />
            </div>

            <div>
              <h2
                id="edit-profile-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Edit Profile
              </h2>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Update your personal information.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close edit profile modal"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          {/* Full Name */}
          <div>
            <label htmlFor="profile-fullName" className={labelClass}>
              Full Name
            </label>

            <div className="relative">
              <UserRound
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="profile-fullName"
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                maxLength={50}
                disabled={isSaving}
                placeholder="Enter your full name"
                className={`${inputClass} pl-10`}
              />
            </div>

            {errors.fullName && (
              <p className="mt-1.5 text-xs font-medium text-red-500">
                {errors.fullName}
              </p>
            )}
          </div>

          {/* Username */}
          <div>
            <label htmlFor="profile-username" className={labelClass}>
              Username
            </label>

            <div className="relative">
              <AtSign
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="profile-username"
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                maxLength={20}
                disabled={isSaving}
                placeholder="your_username"
                className={`${inputClass} pl-10`}
              />
            </div>

            {errors.username && (
              <p className="mt-1.5 text-xs font-medium text-red-500">
                {errors.username}
              </p>
            )}

            <p className="mt-1.5 text-xs text-slate-400">
              Use 3–20 lowercase letters, numbers, or underscores.
            </p>
          </div>

          {/* Bio */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="profile-bio" className={labelClass}>
                Bio
              </label>

              <span className="text-xs text-slate-400">
                {formData.bio.length}/160
              </span>
            </div>

            <div className="relative">
              <FileText
                size={17}
                className="absolute left-3.5 top-3.5 text-slate-400"
              />

              <textarea
                id="profile-bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                maxLength={160}
                rows={4}
                disabled={isSaving}
                placeholder="Tell people a little about yourself..."
                className={`${inputClass} resize-none pl-10`}
              />
            </div>

            {errors.bio && (
              <p className="mt-1.5 text-xs font-medium text-red-500">
                {errors.bio}
              </p>
            )}
          </div>

          {/* General Error */}
          {errors.submit && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
              {errors.submit}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditProfileModal;
