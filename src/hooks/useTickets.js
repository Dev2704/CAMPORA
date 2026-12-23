import { useState, useEffect, useCallback } from "react";
import { api } from "../services/api";
export function useResource(path, params = {}) {
  const [data, set] = useState(null),
    [error, fail] = useState(""),
    [version, bump] = useState(0),
    key = JSON.stringify(params);
  useEffect(() => {
    let live = true;
    set(null);
    fail("");
    if (path)
      api("GET", path, {}, JSON.parse(key))
        .then((v) => live && set(v))
        .catch((e) => live && fail(e.message));
    return () => {
      live = false;
    };
  }, [path, key, version]);
  const refresh = useCallback(() => bump((n) => n + 1), []);
  return { data, error, refresh };
}
export const useTickets = (params) => useResource("/complaints", params);
