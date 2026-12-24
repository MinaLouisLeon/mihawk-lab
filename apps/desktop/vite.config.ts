import { cpSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const outDir = join(import.meta.dirname, "dist/renderer");
const media = join(import.meta.dirname, "node_modules/blockly/media");

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    // Blockly's own pictures, for example the tick in a list. It loads them itself.
    { name: "blockly-media", closeBundle: () => cpSync(media, join(outDir, "blockly"), { recursive: true }) },
  ],
  build: {
    outDir,
    emptyOutDir: true,
  },
});
