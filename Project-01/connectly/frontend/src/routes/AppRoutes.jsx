import { Routes, Route } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import FeedPage from "../pages/FeedPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";

function AppRoutes() {
  return (
    <Routes>
      {/* Authentication routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Main application routes */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<FeedPage />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;
