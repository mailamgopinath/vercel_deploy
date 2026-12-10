// The frame around every admin page: dark sidebar, top bar, and the page itself.
// It also keeps non-admins out.

import React, { Suspense, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Sidebar from "./components/Sidebar";
import TopNavbar from "./components/TopNavbar";
import { ToastProvider } from "./components/ToastNotification";
import { ConfirmProvider } from "./components/ConfirmationModal";
import { Skeleton } from "./components/LoadingSpinner";
import "./admin.css";

function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("stylehub-admin-collapsed") === "1");
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the phone menu after choosing a page.
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  useEffect(() => {
    localStorage.setItem("stylehub-admin-collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  // Not logged in -> login page. Logged in but not an admin -> home page.
  // (The server also checks this, so hiding pages here is just for convenience.)
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;

  return (
    <ToastProvider>
      <div className={`adm-shell ${collapsed ? "collapsed" : ""}`}>
        <Sidebar
          collapsed={collapsed}
          onExpand={() => setCollapsed(false)}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          onLogout={logout}
        />
        <div className="adm-body">
          <TopNavbar user={user} onMenu={() => setMobileOpen(true)} onCollapse={() => setCollapsed((c) => !c)} />
          <main className="adm-main">
            <ConfirmProvider>
              <Suspense fallback={<Skeleton rows={6} height={40} />}>
                {/* The page for the current address (Dashboard, Products ...) appears here */}
                <Outlet />
              </Suspense>
            </ConfirmProvider>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}

export default AdminLayout;
