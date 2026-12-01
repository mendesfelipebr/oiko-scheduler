import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Mesmos imports que um projeto usará após instalar o pacote do npm.
import "oiko-scheduler/style.css";
import "./demo.css";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("Elemento #root não encontrado");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
