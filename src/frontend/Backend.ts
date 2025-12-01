import React from "react";

import { FakeBackend } from "./FakeBackend.js";

const backend = new FakeBackend();
const BackendContext = React.createContext(backend); // Provide default value

export { backend, BackendContext };
