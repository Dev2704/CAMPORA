import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function ProtectedRoute({ roles }) {
  const { user } = useAuth(),
    loc = useLocation();
  if (!user)
    return <Navigate replace to="/login" state={{ from: loc.pathname }} />;
  return roles && !roles.includes(user.role) ? (
    <Navigate replace to="/unauthorized" />
  ) : (
    <Outlet />
  );
}
