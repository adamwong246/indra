import ReactDOM from "react-dom/client";
import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { LandingPage } from "./UI/LandingPage";
import { BaseRouteProvider } from "./contexts/BaseRouteContext.js";
import "./style/style.js";

const root = ReactDOM.createRoot(document.getElementById("root"));

const DevLandingPage = () => {
  return (
    <Router>
      <Routes>
        <Route
          path={`/public/src/frontend/LandingPage.dev.html`}
          element={
            <BaseRouteProvider baseRoute="/public/src/frontend/LandingPage.dev.html">
              <LandingPage />
            </BaseRouteProvider>
          }
        />
      </Routes>
    </Router>
  );
};

root.render(DevLandingPage());
