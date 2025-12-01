import ReactDOM from "react-dom/client";

import { IndraV0 } from "./IndraV0";
import { BackendContext, backend } from "./IndraV0/Backend.js";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BackendContext.Provider value={backend}>
    <div>
      <IndraV0 />
    </div>
  </BackendContext.Provider>
);
