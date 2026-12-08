import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { generateSignatures } from "./signature";

async function boot() {
  await generateSignatures();
  const { default: App } = await import("./App");
  const rootEl = document.getElementById("root");
  if (!rootEl) return;
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

boot();
