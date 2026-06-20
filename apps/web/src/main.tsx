import "./lib/tapizSdk";
import "./lib/env";
import "@tapizlabs/ui/fonts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AppProviders } from "./app/providers";
import { initTelemetry } from "./lib/telemetry";
import "./index.css";
import("./lib/chartSetup");

// Install error telemetry before the React tree renders so uncaught browser
// errors and unhandled rejections are captured from the start.
initTelemetry();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
);
