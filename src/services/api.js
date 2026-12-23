import { validateCapture } from "../utils/capture.js";
import axios from "axios";
import { mockRequest } from "./mockApi.js";
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});
function expire() {
  localStorage.removeItem("campora.auth");
  window.dispatchEvent(new Event("campora-session"));
  if (location.pathname !== "/login") location.assign("/login");
}
http.interceptors.request.use((c) => {
  const a = JSON.parse(localStorage.getItem("campora.auth") || "null");
  if (a?.token) c.headers.Authorization = "Bearer " + a.token;
  return c;
});
http.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401) expire();
    return Promise.reject(Error(e.response?.data?.message || e.message));
  },
);
export async function api(method, path, data = {}, params = {}, onProgress) {
  validateCapture(data.files);
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 110));
    try {
      onProgress?.(15);
      const v = await mockRequest(method, path, data, params);
      onProgress?.(100);
      return v;
    } catch (e) {
      if (e.status === 401) expire();
      throw e;
    }
  }
  let body = data;
  if ((path === "/complaints" && method === "POST") || data.files?.length) {
    body = new FormData();
    for (const [k, v] of Object.entries(data))
      if (k === "files") v.forEach((f) => body.append("files", f));
      else body.append(k, v);
  }
  return (
    await http.request({
      method,
      url: path,
      data: method === "GET" ? undefined : body,
      params,
      onUploadProgress: (e) =>
        onProgress?.(Math.round((100 * e.loaded) / (e.total || e.loaded))),
    })
  ).data;
}
