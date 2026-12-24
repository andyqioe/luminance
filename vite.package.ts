import { defineConfig } from "vite";

/** The package that apps install: one ES module and one stylesheet. */
export default defineConfig({
  build: {
    lib: { entry: "src/package.ts", formats: ["es"], fileName: "index", cssFileName: "styles" },
    rolldownOptions: { external: [/^react/, "glisse"] },
  },
});
