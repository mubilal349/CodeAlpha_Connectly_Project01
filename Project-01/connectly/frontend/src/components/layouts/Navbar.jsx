import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

import NotificationsModal from "../notifications/NotificationsModal";

import {
  Bell,
  Home,
  Menu,
  Search,
  UserRound,
  X,
  Sun,
  Moon,
  LogOut,
  Users,
  ChevronDown,
} from "lucide-react";

import { getUnreadNotificationCount } from "../../services/notificationService";

function Navbar({ onOpenNotifications }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    try {
      const response = await getUnreadNotificationCount();
      setUnreadCount(response.unreadCount || 0);
    } catch (error) {
      console.error("Unable to fetch unread notifications:", error);
    }
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();

    if (!user) return;

    const handleFocus = () => {
      fetchUnreadCount();
    };

    window.addEventListener("focus", handleFocus);

    const interval = window.setInterval(fetchUnreadCount, 60000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(interval);
    };
  }, [fetchUnreadCount, user]);

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
    }`;

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    setIsNotificationsOpen(false);
    setUnreadCount(0);
    navigate("/login");
  };

  const openNotifications = () => {
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    onOpenNotifications?.();
  };
  const displayName = user?.fullName || user?.username || "User";

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0b1120]/90">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/feed" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-xl font-extrabold text-white shadow-lg shadow-blue-600/20">
              C
            </div>

            <div className="hidden sm:block">
              <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Connectly
              </span>
              <p className="-mt-1 text-[10px] font-medium tracking-wider text-slate-400">
                CONNECT. SHARE. GROW.
              </p>
            </div>
          </Link>

          {/* Desktop Search */}
          <div className="hidden max-w-[440px] flex-1 lg:block">
            <div className="group flex items-center gap-3 rounded-2xl border border-transparent bg-slate-100 px-4 py-3 transition-all focus-within:border-blue-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 dark:bg-slate-900 dark:focus-within:border-blue-500/50 dark:focus-within:bg-slate-900">
              <Search
                size={19}
                className="text-slate-400 transition-colors group-focus-within:text-blue-500"
              />

              <input
                type="text"
                placeholder="Search people, posts..."
                className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
              />

              <span className="hidden rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-800 lg:block">
                Search
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/feed" className={navLinkClass}>
              <Home size={18} />
              <span>Home</span>
            </NavLink>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
              className="rounded-xl p-3 text-slate-500 transition-all hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
            >
              {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
            </button>

            {user && (
              <button
                type="button"
                onClick={openNotifications}
                aria-label="Open notifications"
                aria-haspopup="dialog"
                aria-expanded={isNotificationsOpen}
                title="Notifications"
                className="relative rounded-xl p-3 text-slate-500 transition-all hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
              >
                <Bell size={20} />

                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-extrabold leading-none text-white dark:border-[#0b1120]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            {user ? (
              <div className="relative ml-2">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  aria-expanded={isProfileOpen}
                  className="flex items-center gap-2 rounded-2xl border border-slate-200 px-2.5 py-2 transition-all hover:border-blue-200 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-900"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={displayName}
                      className="h-9 w-9 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="hidden text-left xl:block">
                    <p className="max-w-28 truncate text-sm font-bold text-slate-800 dark:text-white">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-slate-400">My account</p>
                  </div>

                  <ChevronDown size={16} className="text-slate-400" />
                </button>

                {isProfileOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close profile menu"
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setIsProfileOpen(false)}
                    />

                    <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900">
                      <div className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {user.email}
                        </p>
                      </div>

                      <Link
                        to="/profile"
                        onClick={() => setIsProfileOpen(false)}
                        className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <UserRound size={18} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <LogOut size={18} />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700"
              >
                Login
              </Link>
            )}
          </nav>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            {user && (
              <button
                type="button"
                onClick={openNotifications}
                aria-label="Open notifications"
                title="Notifications"
                className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell size={20} />

                {unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-extrabold text-white dark:border-[#0b1120]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
            </button>

            <button
              type="button"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="rounded-xl p-2.5 text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-[#0b1120] md:hidden">
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-slate-100 px-4 py-3 dark:bg-slate-900">
              <Search size={19} className="text-slate-400" />
              <input
                type="text"
                placeholder="Search people, posts..."
                className="w-full bg-transparent text-sm outline-none dark:text-white"
              />
            </div>

            {user && (
              <div className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={displayName}
                    className="h-11 w-11 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {user.email}
                  </p>
                </div>
              </div>
            )}

            <nav className="flex flex-col gap-2">
              <NavLink
                to="/feed"
                className={navLinkClass}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Home size={19} />
                Home
              </NavLink>

              <NavLink
                to="/explore"
                className={navLinkClass}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Users size={19} />
                Explore People
              </NavLink>

              {user && (
                <button
                  type="button"
                  onClick={openNotifications}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <span className="flex items-center gap-3">
                    <Bell size={19} />
                    Notifications
                  </span>

                  {unreadCount > 0 && (
                    <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
              )}

              <NavLink
                to="/profile"
                className={navLinkClass}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <UserRound size={19} />
                My Profile
              </NavLink>

              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  <LogOut size={19} />
                  Logout
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="mt-2 rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  Login
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Centered Notifications Modal */}
      {isNotificationsOpen && user && (
        <NotificationsModal
          onClose={() => setIsNotificationsOpen(false)}
          onUnreadCountChange={fetchUnreadCount}
        />
      )}
    </>
  );
}

export default Navbar;
