import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { site } from "./src/data";

function htmlMetaPlugin(): Plugin {
  return {
    name: "night-desk-html-meta",
    transformIndexHtml(html) {
      const cleanUrl = site.url.replace(/\/+$/, "");
      return html
        .replace(/%SITE_TITLE%/g, site.title)
        .replace(/%SITE_DESCRIPTION%/g, site.description)
        .replace(/%SITE_URL%/g, cleanUrl);
    },
  };
}

// Set VITE_BASE when the site is served from a subpath such as
// https://<user>.github.io/<repo>/ (the GitHub Pages workflow does this).
const base =
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.VITE_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [react(), htmlMetaPlugin()],
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
    headers: {
      "Cache-Control": "no-store",
    },
  },
});
