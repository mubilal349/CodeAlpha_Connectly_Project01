import { NavLink } from "react-router-dom";
import { Home, Compass, UserRound, Bell, Settings, Users } from "lucide-react";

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
    name: "Notifications",
    path: "/notifications",
    icon: Bell,
  },
  {
    name: "Friends",
    path: "/friends",
    icon: Users,
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

function Sidebar() {
  const { user } = useAuth();

  const initials = (user?.fullName || user?.username || "U")
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-20 space-y-4">
        {/* Profile Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center text-center">
            {/* User Avatar */}
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName || user.username}
                className="h-16 w-16 rounded-full border-2 border-blue-100 object-cover dark:border-slate-700"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                {initials}
              </div>
            )}

            {/* User Information */}
            <h3 className="mt-3 max-w-full truncate font-semibold text-slate-900 dark:text-white">
              {user?.fullName || user?.username || "Connectly User"}
            </h3>

            <p className="mt-1 max-w-full truncate text-sm text-slate-500 dark:text-slate-400">
              @{user?.username || "username"}
            </p>

            <p className="mt-1 max-w-full truncate text-xs text-slate-400">
              {user?.email || ""}
            </p>
          </div>

          {/* Followers and Following */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {user?.followers?.length ?? 0}
              </p>
              <p className="text-xs text-slate-500">Followers</p>
            </div>

            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {user?.following?.length ?? 0}
              </p>
              <p className="text-xs text-slate-500">Following</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Menu
          </p>

          <div className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </div>
        </nav>

        <p className="px-3 text-xs text-slate-400">
          © 2026 Connectly. All rights reserved.
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
