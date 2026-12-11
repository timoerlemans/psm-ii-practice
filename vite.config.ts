import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// The dev server needs WebSocket connections for hot module replacement; the
// production build does not, so the CSP only allows `ws:` while serving.
function cspConnectSrc(): Plugin {
  let isServe = false;
  return {
    name: "csp-connect-src",
    configResolved(config) {
      isServe = config.command === "serve";
    },
    transformIndexHtml(html) {
      return html.replace("%DEV_CONNECT_SRC%", isServe ? " ws:" : "");
    },
  };
}

export default defineConfig({
  base: "/psm-ii-practice/",
  plugins: [react(), cspConnectSrc()],
});
