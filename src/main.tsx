import React from "react";
import { createRoot } from "react-dom/client";

// Self-hosted font: no requests to Google Fonts, so visitor IP addresses are not shared with a third party.
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/dm-sans/latin-800.css";

import PSMExam from "./PSMExam";

if (!window.storage) {
  window.storage = {
    get(key) {
      const value = localStorage.getItem(key);
      return Promise.resolve(value ? { value } : null);
    },
    set(key, value) {
      localStorage.setItem(key, value);
      return Promise.resolve();
    },
    delete(key) {
      localStorage.removeItem(key);
      return Promise.resolve();
    },
  };
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root was not found.");
}

createRoot(rootElement).render(
  <React.StrictMode>
    <PSMExam />
  </React.StrictMode>,
);
