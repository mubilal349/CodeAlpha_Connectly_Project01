import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { io } from "socket.io-client";

import { useAuth } from "../context/AuthContext";
import { getToken } from "../utils/auth";

import Navbar from "../components/layouts/Navbar";
import Sidebar from "../components/layouts/Sidebar";
import BackToTop from "../components/layouts/BackToTop";
import NotificationsModal from "../components/notifications/NotificationsModal";

function MainLayout() {
  const { user } = useAuth();

  useEffect(() => {
    const token = getToken();
    const userId = user?._id || user?.id;

    if (!token || !userId) return;

    const socket = io("http://127.0.0.1:5001", {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    const handleNewNotification = (payload) => {
      const notification = payload?.notification || payload;

      window.dispatchEvent(
        new CustomEvent("connectly:notification:new", {
          detail: notification,
        }),
      );

      window.dispatchEvent(new Event("connectly:notifications-updated"));
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
      socket.disconnect();
    };
  }, [user?._id, user?.id]);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <Navbar onOpenNotifications={() => setIsNotificationsOpen(true)} />

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <Sidebar onOpenNotifications={() => setIsNotificationsOpen(true)} />

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <BackToTop />

      {isNotificationsOpen && (
        <NotificationsModal
          onClose={() => setIsNotificationsOpen(false)}
          onUnreadCountChange={() => {
            window.dispatchEvent(new Event("connectly:notifications-updated"));
          }}
        />
      )}
    </div>
  );
}

export default MainLayout;
