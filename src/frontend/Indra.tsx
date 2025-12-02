import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { DBProvider } from "./data/DBContext.jsx";
import { store } from "./data/store.js";
import { IndraApp } from "./IndraApp.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <DBProvider>
      <IndraApp />
    </DBProvider>
  </Provider>
);
