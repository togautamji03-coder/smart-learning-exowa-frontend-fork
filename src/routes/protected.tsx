import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import { RootState } from "@/store";

const ProtectedRoute: React.FC = () => {
  const location = useLocation();

  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth
  );

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: location }}
      />
    );
  }

  const role = user?.role || localStorage.getItem("role") || "";
  const path = location.pathname;
  const childOnlyBlocked = ["/children", "/learning-cycle", "/syllabus", "/subject", "/users", "/admin/teachers", "/admin/parents"].some((p) => path === p || path.startsWith(p + "/"));
  if ((role === "child" || role === "student") && childOnlyBlocked) {
    return <Navigate to="/" replace />;
  }
  if (role === "parent" && ["/learning-cycle", "/syllabus", "/subject", "/users", "/admin/teachers", "/admin/parents"].some((p) => path === p || path.startsWith(p + "/"))) {
    return <Navigate to="/" replace />;
  }
  if (role === "child" || role === "student") {
    if (["/hierarchy", "/hierarchy/invite-parent"].some((p) => path === p || path.startsWith(p + "/"))) return <Navigate to="/" replace />;
  }
  if (role === "admin" && path === "/hierarchy/invite-parent") return <Navigate to="/" replace />;
  if (role === "parent" && path === "/hierarchy/invite-parent") return <Navigate to="/hierarchy" replace />;
  if (role === "teacher" && ["/children", "/users", "/syllabus", "/subject", "/admin/teachers", "/admin/parents"].some((p) => path === p || path.startsWith(p + "/"))) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

export default ProtectedRoute;