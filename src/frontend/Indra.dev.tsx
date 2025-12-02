import React from "react";
import { Provider } from "react-redux";
import { store } from "./data/store.js";
import { DBProvider } from "./contexts/DBContext.jsx";

import { IndraApp } from "./IndraApp";
import ReactDOM from "react-dom/client";

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <DBProvider>
      <IndraApp />
    </DBProvider>
  </Provider>
);
