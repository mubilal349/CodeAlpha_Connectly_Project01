import { Outlet } from "react-router-dom";

import Navbar from "../components/layouts/Navbar";
import Sidebar from "../components/layouts/Sidebar";

import BackToTop from "../components/layouts/BackToTop";

function MainLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Top Navigation */}
      <Navbar />

      {/* Main Application */}
      <div className="mx-auto flex w-full max-w-[1440px] items-start gap-6 px-4 py-6 sm:px-6 lg:gap-8 lg:px-8">
        {/* Left Sidebar */}
        <aside className="hidden w-[260px] shrink-0 lg:block">
          <div className="sticky top-24">
            <Sidebar />
          </div>
        </aside>

        {/* Main Feed / Page Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-3xl">
            <Outlet />
          </div>
        </main>
      </div>
      <BackToTop />
    </div>
  );
}

export default MainLayout;
