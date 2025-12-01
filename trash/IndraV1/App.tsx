import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { useBaseRoute } from "./contexts/BaseRouteContext";

import "./index.css";

const App: React.FC = () => {
  const { auth } = useAuth();
  const baseRoute = useBaseRoute();

  return (
    <Router>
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
        {/* Fallback route for SPA routing */}
        <Route path="*" element={<Navigate to={`${baseRoute}/`} replace />} />
      </Routes>
    </Router>
  );
};

export default App;
