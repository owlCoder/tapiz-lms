import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import { createRequire } from "node:module";
import { fileURLToPath, URL } from "node:url";

/*
 * Version comes from package.json — the single source of truth for the ecosystem
 * `M.DDMMYY[.N]-{w|a}` scheme. It used to be derived here as a hardcoded major "1"
 * plus the build date, which silently pinned every build to v1 no matter what
 * package.json said, and re-dated the app on every rebuild. The "-w" platform
 * suffix is dropped for display: the About panel already states the platform.
 */
const now = new Date();
const { version: pkgVersion } = createRequire(import.meta.url)("./package.json") as { version: string };
const version = pkgVersion.replace(/-[wa]$/, "");


// `npm run build:analyze` builds with mode "analyze" and emits dist/stats.html.
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    dedupe: ["react", "react-dom", "@tiptap/core", "@tiptap/pm"],
  },
  server: {
    // Bind both IP stacks. Vite's default bind came up IPv6-only ([::1]:5173) here, so
    // anything resolving "localhost" to IPv4 127.0.0.1 got ECONNREFUSED.
    host: "0.0.0.0",
    fs: {
      // "../.." covers the tapiz-lms monorepo, including the packages/ui workspace that
      // @tapizlabs/ui symlinks to, so its bundled font files (dist/files/*.woff2) don't 403.
      allow: ["../.."],
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILD_DATE__: JSON.stringify(now.toISOString()),
    // Web and API are different sites on vercel.app, so the session cookie goes through the
    // rewrite in vercel.json.
    ...(process.env.VERCEL && {
      "import.meta.env.VITE_TAPIZ_AUTH_API_URL": JSON.stringify(process.env.VITE_TAPIZ_AUTH_API_URL ?? "/api"),
    }),
  },
  plugins: [
    react(),
    ...(mode === "analyze"
      ? [visualizer({ filename: "dist/stats.html", open: false, gzipSize: true })]
      : []),
  ],
  build: {
    sourcemap: false,
  },
}));
