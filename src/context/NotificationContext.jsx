import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";
const Context = createContext({});
export function NotificationProvider({ children }) {
  const { user } = useAuth(),
    [items, set] = useState([]),
    [toast, setToast] = useState(null);
  const alert = useCallback(
    (text, error = false) => setToast({ text, error, key: Date.now() }),
    [],
  );
  const refresh = useCallback(async () => {
    if (!user) return set([]);
    try {
      set(await api("GET", "/notifications"));
    } catch (e) {
      alert(e.message, true);
    }
  }, [user?.id, alert]);
  useEffect(() => {
    refresh();
    const changed = (e) => {
      if (e.key === "campora.db.v1") refresh();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [refresh]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3700);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function read(id) {
    await api("PATCH", "/notifications/" + id + "/read");
    await refresh();
  }
  return (
    <Context.Provider value={{ items, refresh, read, alert }}>
      {children}
      {toast && (
        <div
          role={toast.error ? "alert" : "status"}
          className={"toast " + (toast.error ? "err" : "")}
        >
          {toast.text}
        </div>
      )}
    </Context.Provider>
  );
}
export const useNotice = () => useContext(Context);
