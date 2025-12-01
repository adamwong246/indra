import ReactDOM from "react-dom/client";
import App from "./IndraV1/App";
import { BaseRouteProvider } from "./IndraV1/contexts/BaseRouteContext";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <BaseRouteProvider baseRoute="/public/dev/IndraV1.stories.html">
    <App />
  </BaseRouteProvider>
);
