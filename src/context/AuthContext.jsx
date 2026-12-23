import React, { createContext, useContext, useState, useEffect } from "react";
import { api } from "../services/api";
const Context = createContext(null),
  stored = () =>
    normalize(JSON.parse(localStorage.getItem("campora.auth") || "null"));
function normalize(session) {
  if (session && ["student", "faculty"].includes(session.user.role))
    return { ...session, user: { ...session.user, role: "user" } };
  return session;
}

export function AuthProvider({ children }) {
  const [auth, set] = useState(stored);
  useEffect(() => {
    const sync = () => set(stored());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function authenticate(path, body) {
    const a = normalize(await api("POST", "/auth/" + path, body));
    localStorage.setItem("campora.auth", JSON.stringify(a));
    set(a);
    return a.user;
  }
  function logout() {
    localStorage.removeItem("campora.auth");
    set(null);
  }
  return (
    <Context.Provider value={{ ...auth, authenticate, logout }}>
      {children}
    </Context.Provider>
  );
}
export const useAuth = () => useContext(Context);
