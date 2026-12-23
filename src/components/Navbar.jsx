import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import { Bell, ChevronDown, LogIn } from "lucide-react";
import Sidebar, { linksFor } from "./Sidebar";
import { useAuth } from "../context/AuthContext";
import { useNotice } from "../context/NotificationContext";
import { Logo } from "./ui";
export default function Shell() {
  const { user, logout } = useAuth(),
    { items } = useNotice(),
    nav = useNavigate(),
    { pathname } = useLocation(),
    [menu, set] = useState(false),
    ref = useRef();
  useEffect(() => {
    set(false);
  }, [pathname]);
  useEffect(() => {
    function off(e) {
      if (
        e.key === "Escape" ||
        (e.type === "pointerdown" && !ref.current?.contains(e.target))
      )
        set(false);
    }
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", off);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", off);
    };
  }, []);
  const links = linksFor(user?.role),
    label =
      links.find((x) => x[2] === pathname)?.[1] ||
      (pathname.includes("/tickets/") ? "Ticket details" : "Campus portal"),
    count = items.filter((x) => !x.read).length;
  return (
    <div className={user ? "shell" : "shell guest"}>
      <Sidebar />
      <div className="workspace">
        <header className="topbar">
          <div className="crumb">IIST Indore / {label}</div>
          <span className="mobilebrand">
            <Logo />
          </span>
          <div className="topactions">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="notifybell"
                  aria-label={"Notifications, " + count + " unread"}
                >
                  <Bell size={20} />
                  {count > 0 && (
                    <span className="unread-count" aria-hidden="true">
                      {count}
                    </span>
                  )}
                </Link>
                <div ref={ref} className="profile">
                  <button
                    className="quiet"
                    aria-expanded={menu}
                    onClick={() => set(!menu)}
                  >
                    <span className="profile-name">
                      {user.name} · <span>{user.role}</span>
                    </span>
                    <span className="avatar">
                      {user.name
                        .split(" ")
                        .map((v) => v[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <ChevronDown size={14} />
                  </button>
                  {menu && (
                    <div className="pop">
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                      <button
                        onClick={() => {
                          logout();
                          nav("/login");
                        }}
                      >
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link className="toplogin" to="/login">
                  <LogIn size={16} />
                  Log in
                </Link>
                <Link className="btn primary small" to="/register">
                  Register
                </Link>
              </>
            )}
          </div>
        </header>
        <main>
          <Outlet />
        </main>
        <nav className="bottomnav">
          {links.map(([I, n, p]) => (
            <Link key={p} className={pathname === p ? "active" : ""} to={p}>
              <I size={18} />
              {{
                "/complaints": "Tickets",
                "/submit": "Submit",
                "/assistant": "Assistant",
                "/notifications": "Alerts",
              }[p] || n}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
