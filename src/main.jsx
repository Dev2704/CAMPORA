import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-800.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./style.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import AppRoutes from "./routes/AppRoutes";
function Workspace() {
  const { user } = useAuth();
  return (
    <NotificationProvider key={user?.id || "guest"}>
      <AppRoutes />
    </NotificationProvider>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  </BrowserRouter>,
);
