import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { BaseRouteProvider } from "./contexts/BaseRouteContext";

ReactDOM.createRoot(document.getElementById("root")!).render(

    <BaseRouteProvider baseRoute="/src/frontend/index.dev.html">
      <App />
    </BaseRouteProvider>

);
