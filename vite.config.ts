import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const resolve_path = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/** The gallery: `npm run dev` serves it, and `npm run app` opens its build in Electron. */
export default defineConfig({
  root: resolve_path("./gallery"),
  base: "./",
  plugins: [react()],
  resolve: { alias: { luminance: resolve_path("./src/index.ts") } },
  build: { outDir: resolve_path("./dist-gallery"), emptyOutDir: true },
});
