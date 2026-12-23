import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Shell from "../components/Navbar";
import Protected from "./ProtectedRoute";
import Overview, { Assistant } from "../pages/common/Overview";
import Auth from "../pages/auth/Auth";
import Submit from "../pages/student/Submit";
import Ticket from "../pages/common/Ticket";
import Complaints from "../pages/common/Complaints";
import Staff from "../pages/staff/Dashboard";
const Admin = React.lazy(() => import("../pages/admin/Dashboard"));
const Reports = React.lazy(() =>
  import("../pages/admin/Dashboard").then((m) => ({ default: m.Reports })),
);
import { Loading } from "../components/ui";
import Management from "../pages/admin/Management";
import { ErrorPage, Success, Notifications } from "../pages/common/Misc";
import { useAuth } from "../context/AuthContext";
import { destination } from "../data/constants";
export default function AppRoutes() {
  const { user } = useAuth();
  return (
    <React.Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" registering />} />
        <Route element={<Shell />}>
          <Route
            index
            element={
              user ? (
                <Navigate replace to={destination(user.role)} />
              ) : (
                <Overview />
              )
            }
          />
          <Route path="assistant" element={<Assistant />} />
          <Route path="unauthorized" element={<ErrorPage denied />} />
          <Route element={<Protected />}>
            <Route path="complaints" element={<Complaints />} />
            <Route path="tickets/:id" element={<Ticket />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>
          <Route element={<Protected roles={["user"]} />}>
            <Route path="home" element={<Overview />} />
            <Route path="submit" element={<Submit />} />
            <Route path="success/:id" element={<Success />} />
          </Route>
          <Route element={<Protected roles={["staff"]} />}>
            <Route path="staff" element={<Staff />} />
          </Route>
          <Route element={<Protected roles={["admin"]} />}>
            <Route path="admin" element={<Admin />} />
            <Route path="admin/reports" element={<Reports />} />
            {["users", "departments"].map((t) => (
              <Route
                key={t}
                path={"admin/" + t}
                element={<Management key={t} type={t} />}
              />
            ))}
          </Route>
          <Route path="*" element={<ErrorPage />} />
        </Route>
      </Routes>
    </React.Suspense>
  );
}
