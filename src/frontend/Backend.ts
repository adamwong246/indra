import React from "react";

import { FakeBackend } from "./data/FakeBackend.js";

const backend = new FakeBackend();
const BackendContext = React.createContext(backend); // Provide default value

export { backend, BackendContext };
