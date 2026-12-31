import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import Loading from "./components/common/Loading";
import { useAuth } from "./context/AuthContext";
import Admin from "./pages/Admin";
import Dashboard from "./pages/Dashboard";
import Journal from "./pages/Journal";
import Login from "./pages/Login";
import MonthlyPlan from "./pages/MonthlyPlan";
import NotFound from "./pages/NotFound";
import Progress from "./pages/Progress";
import ReadingDetail from "./pages/ReadingDetail";
import ReadingPlan from "./pages/ReadingPlan";
import Settings from "./pages/Settings";

function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading fullPage label="Opening Walk With Me…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/plan" element={<ReadingPlan />} />
          <Route path="/plan/:month" element={<MonthlyPlan />} />
          <Route path="/read/:dayNumber" element={<ReadingDetail />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
