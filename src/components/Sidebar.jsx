import React from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Plus,
  Tickets,
  Bell,
  LogOut,
  Users,
  Building2,
  ChartNoAxesCombined,
  Sparkle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { destination } from "../data/constants";
export function linksFor(role) {
  return [
    [LayoutDashboard, "Dashboard", role ? destination(role) : "/"],
    ...(!role || role === "user"
      ? [
          [Plus, "Submit Complaint", "/submit"],
          [Tickets, "My Complaints", "/complaints"],
        ]
      : [
          [
            Tickets,
            role === "admin" ? "All complaints" : "Department tickets",
            "/complaints",
          ],
        ]),
    [Bell, "Notifications", "/notifications"],
    ...(!role || role === "user"
      ? [[Sparkle, "Campus Assistant", "/assistant"]]
      : []),
    ...(role === "admin"
      ? [
          [Users, "Users", "/admin/users"],
          [Building2, "Departments", "/admin/departments"],
          [ChartNoAxesCombined, "Reports", "/admin/reports"],
        ]
      : []),
  ];
}
export default function Sidebar() {
  const { user, logout } = useAuth(),
    nav = useNavigate();
  return (
    <aside className="sidebar">
      <Link className="logoLink" to={user ? destination(user.role) : "/"}>
        <strong>CAMPORA</strong>
        <small>Campus Operations Portal</small>
      </Link>
      <div className="navcaption">WORKSPACE</div>
      <nav>
        {linksFor(user?.role).map(([I, n, p]) => (
          <NavLink end key={p} to={p}>
            <I size={15} />
            {n}
          </NavLink>
        ))}
      </nav>
      <div className="sidefoot">
        <div className="sideaccount">
          <div>
            <strong>{user?.name || "Campus portal"}</strong>
            <small>{user ? user.role : "Guest workspace"}</small>
          </div>
        </div>
        {user && (
          <button
            className="quiet"
            onClick={() => {
              logout();
              nav("/login");
            }}
          >
            <LogOut size={15} />
            Sign out
          </button>
        )}
      </div>
    </aside>
  );
}
