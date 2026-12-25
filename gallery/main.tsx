import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import "../design/example.css";
import { Gallery } from "./gallery";
import "./gallery.css";
import "./pages/pages.css";
import "./studio/studio.css";

const root_element = document.getElementById("root");
if (!root_element) throw new Error("The page has no #root element.");

createRoot(root_element).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
);
