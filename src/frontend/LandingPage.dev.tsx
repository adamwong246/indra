import ReactDOM from "react-dom/client";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { LandingPage } from "./LandingPage.js";

import "./style.js";
import {
  BaseRouteProvider,
  useBaseRoute,
} from "./contexts/BaseRouteContext.js";

const root = ReactDOM.createRoot(document.getElementById("root"));

const DevLandingPage = () => {
  // const baseRoute = useBaseRoute();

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
