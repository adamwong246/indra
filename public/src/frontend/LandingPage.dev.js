import {
  BaseRouteProvider,
  BrowserRouter,
  LandingPage,
  Route,
  Routes,
  __toESM,
  require_client,
  require_jsx_runtime
} from "../../chunk-3AAXHUIV.js";

// src/frontend/LandingPage.dev.tsx
var import_client = __toESM(require_client(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var root = import_client.default.createRoot(document.getElementById("root"));
var DevLandingPage = () => {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrowserRouter, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Routes, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Route,
    {
      path: `/public/src/frontend/LandingPage.dev.html`,
      element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BaseRouteProvider, { baseRoute: "/public/src/frontend/LandingPage.dev.html", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPage, {}) })
    }
  ) }) });
};
root.render(DevLandingPage());
