import { defineConfig } from "tsup";

export default defineConfig({
    entry: ["api/index.ts"],
    outDir: "dist",
    bundle: true,
    splitting: false,
    sourcemap: false,
    clean: true,
    minify: true,
    format: ["cjs"],
    target: "node22",
    platform: "node",
    noExternal: [/.*/],
});