import React from "react";
import { createRoot } from "react-dom/client";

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
