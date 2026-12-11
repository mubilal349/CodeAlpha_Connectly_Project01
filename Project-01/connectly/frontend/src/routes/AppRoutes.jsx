import { Routes, Route } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import FeedPage from "../pages/FeedPage";

function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<FeedPage />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;
