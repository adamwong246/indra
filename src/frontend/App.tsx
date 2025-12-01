import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useBaseRoute } from "./contexts/BaseRouteContext";
import { useAuth } from "./hooks/useAuth";
import { LandingPage } from "./LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";

import "./index.css";

export const App: React.FC = () => {
  const { auth } = useAuth();
  const baseRoute = useBaseRoute();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path={`${baseRoute}/`}
          element={
            !auth.isAuthenticated ? (
              <LandingPage />
            ) : (
              <Navigate to={`${baseRoute}/dashboard`} replace />
            )
          }
        />
        <Route
          path={`${baseRoute}/auth`}
          element={
            !auth.isAuthenticated ? (
              <AuthPage />
            ) : (
              <Navigate to={`${baseRoute}/dashboard`} replace />
            )
          }
        />
        <Route
          path={`${baseRoute}/dashboard`}
          element={
            auth.isAuthenticated ? (
              <DashboardPage />
            ) : (
              <Navigate to={`${baseRoute}/auth`} replace />
            )
          }
        />

        <Route path="*" element={<Navigate to={`${baseRoute}/`} replace />} />
      </Routes>
    </BrowserRouter>
  );
};
