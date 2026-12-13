import { useRef } from "react";

import {
  Camera,
  CalendarDays,
  MapPin,
  Pencil,
  UserPlus,
  UserCheck,
  LoaderCircle,
  Sparkles,
  UserRound,
  Clock,
  LockKeyhole,
  Ban,
  ShieldCheck,
} from "lucide-react";

function ProfileHeader({
  user,
  isOwnProfile = false,
  isFollowing = false,
  isFollowRequested = false,
  isBlocked = false,
  onEdit,
  onFollowToggle,
  onBlockToggle,
  onAvatarChange,
  isFollowingLoading = false,
  isBlockingLoading = false,
  isAvatarUploading = false,
}) {
  const avatarInputRef = useRef(null);

  if (!user) return null;

  const fullName = user.fullName || "Connectly User";
  const username = user.username || "user";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "Connectly member";

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarSelection = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Avatar image cannot exceed 5 MB.");
      event.target.value = "";
      return;
    }

    onAvatarChange?.(file);
    event.target.value = "";
  };

  const handleBlockToggle = () => {
    const confirmed = window.confirm(
      isBlocked
        ? `Are you sure you want to unblock ${fullName}?`
        : `Are you sure you want to block ${fullName}? They will no longer be able to interact with you.`,
    );

    if (confirmed) {
      onBlockToggle?.();
    }
  };

  const buttonLabel = isFollowing
    ? "Following"
    : isFollowRequested
      ? "Requested"
      : "Follow";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Cover Section */}
      <div className="relative h-36 overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 sm:h-48 md:h-56">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[30px] border-white/30" />
          <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full border-[35px] border-white/20" />
        </div>

        <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
          <Sparkles size={14} />
          Connectly Member
        </div>
      </div>

      {/* Profile Information */}
      <div className="px-4 pb-5 sm:px-6 sm:pb-6">
        <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          {/* Avatar */}
          <div className="relative w-fit">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={fullName}
                className="h-28 w-28 rounded-2xl border-4 border-white bg-white object-cover shadow-lg dark:border-slate-900 dark:bg-slate-900 sm:h-32 sm:w-32"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-blue-500 to-indigo-600 text-3xl font-bold text-white shadow-lg dark:border-slate-900 sm:h-32 sm:w-32">
                {initials || <UserRound size={35} />}
              </div>
            )}

            {isOwnProfile && (
              <>
                <button
                  type="button"
                  onClick={handleAvatarClick}
                  disabled={isAvatarUploading}
                  aria-label="Change profile picture"
                  className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-xl border-4 border-white bg-blue-600 text-white shadow-md transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-900"
                >
                  {isAvatarUploading ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Camera size={17} />
                  )}
                </button>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarSelection}
                  className="hidden"
                />
              </>
            )}
          </div>

          {/* Profile Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:pb-1">
            {isOwnProfile ? (
              <button
                type="button"
                onClick={onEdit}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-500/40 dark:hover:bg-blue-500/10 dark:hover:text-blue-400 sm:flex-none"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            ) : (
              <>
                {/* Follow / Following / Requested */}
                <button
                  type="button"
                  onClick={onFollowToggle}
                  disabled={
                    isFollowingLoading || isBlockingLoading || isBlocked
                  }
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${
                    isFollowing
                      ? "border border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                      : isFollowRequested
                        ? "border border-amber-200 bg-amber-50 text-amber-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                        : "bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                  }`}
                >
                  {isFollowingLoading ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : isFollowing ? (
                    <UserCheck size={16} />
                  ) : isFollowRequested ? (
                    <Clock size={16} />
                  ) : (
                    <UserPlus size={16} />
                  )}

                  {isFollowingLoading ? "Please wait..." : buttonLabel}
                </button>

                {/* Block / Unblock */}
                <button
                  type="button"
                  onClick={handleBlockToggle}
                  disabled={isBlockingLoading || isFollowingLoading}
                  aria-label={isBlocked ? "Unblock user" : "Block user"}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${
                    isBlocked
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                      : "border-red-200 bg-white text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-500/10"
                  }`}
                >
                  {isBlockingLoading ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : isBlocked ? (
                    <ShieldCheck size={16} />
                  ) : (
                    <Ban size={16} />
                  )}

                  {isBlockingLoading
                    ? "Please wait..."
                    : isBlocked
                      ? "Unblock"
                      : "Block"}
                </button>
              </>
            )}
          </div>
        </div>

        {/* User Details */}
        <div className="mt-5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {fullName}
          </h1>

          <p className="mt-1 text-sm font-medium text-blue-600 dark:text-blue-400">
            @{username}
          </p>

          {user.canViewPosts === false && !isOwnProfile ? (
            <div className="mt-4 max-w-2xl">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Bio
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="text-sm tracking-widest text-slate-400 dark:text-slate-500">
                  ____________________
                </span>
                <LockKeyhole size={14} className="text-slate-400" />
              </div>

              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Bio visible to approved followers only.
              </p>
            </div>
          ) : (
            <p className="mt-4 max-w-2xl whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 dark:text-slate-300">
              {user.bio || "This user hasn't added a bio yet."}
            </p>
          )}

          {/* Additional Information */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <CalendarDays size={15} />
              <span>Joined {memberSince}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <MapPin size={15} />
              <span>Connectly Community</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProfileHeader;
