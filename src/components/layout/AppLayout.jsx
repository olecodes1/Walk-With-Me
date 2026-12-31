import { Outlet } from "react-router-dom";
import { useData } from "../../context/DataContext";
import useDailyReminder from "../../hooks/useDailyReminder";
import MobileNavigation from "./MobileNavigation";
import Navbar from "./Navbar";

export default function AppLayout() {
  useDailyReminder();
  const { dataError, clearError } = useData();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <div className="container-xxl px-3 px-lg-4">
          {dataError && (
            <div className="alert alert-danger d-flex align-items-start gap-2 rounded-4 border-0" role="alert">
              <i className="bi bi-exclamation-triangle-fill mt-1" aria-hidden="true" />
              <div className="flex-grow-1">{dataError}</div>
              <button type="button" className="btn-close" onClick={clearError} aria-label="Dismiss" />
            </div>
          )}
          <Outlet />
        </div>
      </main>
      <MobileNavigation />
    </div>
  );
}
