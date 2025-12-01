import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useBaseRoute } from "./contexts/BaseRouteContext";
import { useAuth } from "./hooks/useAuth";
import { LandingPage } from "./LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { IndraApp } from "./IndraApp";
import { BackendContext, backend } from "./Backend"; // Add this import
import { Provider } from "react-redux"; // Add this import
import { store } from "./store"; // Add this import
import { DBProvider } from "./DBContext"; // Add this import

import "./index.css";

export const App: React.FC = () => {
  const { auth } = useAuth();
  const baseRoute = useBaseRoute();

  return (
    <Provider store={store}> {/* Add Redux Provider */}
      <BackendContext.Provider value={backend}> {/* Add BackendContext Provider */}
        <DBProvider> {/* Add DBProvider */}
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
                    <IndraApp />
                  ) : (
                    <Navigate to={`${baseRoute}/auth`} replace />
                  )
                }
              />

              <Route path="*" element={<Navigate to={`${baseRoute}/`} replace />} />
            </Routes>
          </BrowserRouter>
        </DBProvider>
      </BackendContext.Provider>
    </Provider>
  );
};
