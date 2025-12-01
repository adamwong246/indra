import React from "react";
import { BaseRouteProvider } from "./contexts/BaseRouteContext";


import ReactDOM from "react-dom/client";
import { App } from "./App";



ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BaseRouteProvider baseRoute="/src/frontend/index.html">
      <App />
    </BaseRouteProvider>
  </React.StrictMode>
);

export default App;
