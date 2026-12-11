import { NavLink } from "react-router-dom";
import { Home, Compass, UserRound, Bell, Settings, Users } from "lucide-react";

const menuItems = [
  {
    name: "Home",
    path: "/",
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
  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-20 space-y-4">
        {/* Profile Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              C
            </div>

            <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
              Welcome to Connectly
            </h3>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Connect with people around you.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                --
              </p>
              <p className="text-xs text-slate-500">Followers</p>
            </div>

            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                --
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
