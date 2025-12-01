import { IndraV0 } from "./IndraV0";
import { BackendContext, backend } from "./IndraV0/Backend.js";

export default (
  <BackendContext.Provider value={backend}>
    <div>
      <IndraV0 />
    </div>
  </BackendContext.Provider>
);
