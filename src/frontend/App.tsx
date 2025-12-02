import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { BackendContext, backend } from "./Backend";
import { useBaseRoute } from "./contexts/BaseRouteContext";
import { DBProvider } from "./contexts/DBContext";
import { useAuth } from "./hooks/useAuth";
import { IndraApp } from "./IndraApp";
import { LandingPage } from "./UI/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { store } from "./data/store";

import "./style/index.css";

export const App: React.FC = () => {
  const { auth } = useAuth();
  const baseRoute = useBaseRoute();

  return (
    <Provider store={store}>
      <BackendContext.Provider value={backend}>
        <DBProvider>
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

              <Route
                path="*"
                element={<Navigate to={`${baseRoute}/`} replace />}
              />
            </Routes>
          </BrowserRouter>
        </DBProvider>
      </BackendContext.Provider>
    </Provider>
  );
};
