import "./lib/tapizSdk";
import "./lib/env";
import "@tapizlabs/ui/fonts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AppProviders } from "./app/providers";
import { initTelemetry } from "./lib/telemetry";
import { initAccessibility } from "./shared/hooks/useAccessibility";
import { registerServiceWorker } from "./lib/registerSW";
import "./index.css";

// Install error telemetry before the React tree renders so uncaught browser
// errors and unhandled rejections are captured from the start.
initTelemetry();

// Apply stored accessibility preferences (font scale, reduced motion) before first paint.
initAccessibility();

// Offline app-shell + static-asset caching (production only).
registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
);
