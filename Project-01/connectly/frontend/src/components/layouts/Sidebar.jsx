import { Link, NavLink } from "react-router-dom";

import {
  Home,
  Compass,
  UserRound,
  Settings,
  Users,
  Bell,
  Bookmark,
  Plus,
  ChevronRight,
  Sparkles,
  MessageCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const menuItems = [
  {
    name: "Home",
    path: "/feed",
    icon: Home,
    end: true,
  },
  {
    name: "Explore People",
    path: "/explore",
    icon: Compass,
  },
  {
    name: "My Profile",
    path: "/profile",
    icon: UserRound,
  },
  {
    name: "Friends",
    path: "/friends",
    icon: Users,
  },

  {
    name: "Messages",
    path: "/messages",
    icon: MessageCircle,
  },
  {
    name: "Saved Posts",
    path: "/saved",
    icon: Bookmark,
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

function Sidebar({ onOpenNotifications }) {
  const { user } = useAuth();

  const displayName = user?.fullName || user?.username || "Connectly User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="hidden w-[260px] shrink-0 lg:block">
      <div className="space-y-5">
        {/* Profile Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
          {/* Profile Cover */}
          <div className="relative h-20 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700">
            <div className="absolute -bottom-8 left-5">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  className="h-[68px] w-[68px] rounded-2xl border-4 border-white object-cover shadow-md dark:border-slate-900"
                />
              ) : (
                <div className="flex h-[68px] w-[68px] items-center justify-center rounded-2xl border-4 border-white bg-blue-100 text-xl font-extrabold text-blue-600 shadow-md dark:border-slate-900 dark:bg-slate-800 dark:text-blue-400">
                  {initials}
                </div>
              )}
            </div>

            <div className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white backdrop-blur-sm">
              <Sparkles size={16} />
            </div>
          </div>

          {/* Profile Information */}
          <div className="px-5 pb-5 pt-11">
            <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
              {displayName}
            </h3>

            <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
              @{user?.username || "username"}
            </p>

            {user?.bio && (
              <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {user.bio}
              </p>
            )}

            {/* Profile Statistics */}
            <div className="mt-5 grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 pt-4 dark:divide-slate-800 dark:border-slate-800">
              <div className="text-center">
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {user?.followers?.length ?? 0}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-400">
                  Followers
                </p>
              </div>

              <div className="text-center">
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {user?.following?.length ?? 0}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-400">
                  Following
                </p>
              </div>
            </div>

            {/* View Profile */}
            <Link
              to="/profile"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-50 py-2.5 text-sm font-bold text-blue-600 transition-all hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20"
            >
              View Profile
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between px-3 pb-3 pt-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
              Main Menu
            </p>
          </div>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={19}
                        strokeWidth={isActive ? 2.5 : 2}
                        className="shrink-0"
                      />
                      <span className="flex-1">{item.name}</span>

                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={onOpenNotifications}
              className="group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Bell size={19} className="shrink-0" />
              <span className="flex-1">Notifications</span>
            </button>
          </nav>
        </div>

        {/* Create Post Card */}
        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-lg shadow-blue-600/10">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Plus size={21} />
          </div>

          <h3 className="text-base font-bold">Share something new</h3>

          <p className="mt-1 text-xs leading-relaxed text-blue-100">
            Your thoughts and ideas deserve to be shared with the community.
          </p>

          <Link
            to="/feed"
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 transition-all hover:bg-blue-50"
          >
            Create a Post
            <Plus size={16} />
          </Link>
        </div>

        {/* Footer */}
        <div className="px-3 pb-3">
          <p className="text-xs font-medium text-slate-400">© 2026 Connectly</p>

          <p className="mt-1 text-[11px] text-slate-400">
            Connect. Share. Grow.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
