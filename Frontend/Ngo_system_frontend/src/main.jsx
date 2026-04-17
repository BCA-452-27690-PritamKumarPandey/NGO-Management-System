/**
 * Entry point (main.jsx)
 * ----------------------
 * Minimal bootstrapping of the React application. Keeps DOM mount simple
 * so students can focus on `App.jsx` for routing and layout logic.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./css/index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
