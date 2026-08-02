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
      // "../.." covers the tapiz-lms monorepo; "../../../tapiz-design-system" additionally covers the
      // npm-linked sibling repo (local dev only — @tapizlabs/ui resolves through a symlink there,
      // and Vite's fs.allow doesn't traverse symlinks up past the linked target's real path) so its
      // bundled font files (dist/files/*.woff2) don't 403.
      allow: ["../..", "../../../tapiz-design-system"],
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILD_DATE__: JSON.stringify(now.toISOString()),
  },
  plugins: [
    react(),
    ...(mode === "analyze"
      ? [visualizer({ filename: "dist/stats.html", open: false, gzipSize: true })]
      : []),
  ],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;

          if (id.includes("@fontsource")) return "vendor-fonts";

          if (id.includes("react-dom")) return "vendor-react-dom";
          if (
            id.includes("/react/") ||
            id.includes("/react-is/") ||
            id.includes("/scheduler/")
          )
            return "vendor-react-core";

          if (id.includes("react-router")) return "vendor-router";
          if (id.includes("@tiptap") || id.includes("prosemirror"))
            return "vendor-tiptap";
          if (id.includes("chart.js") || id.includes("react-chartjs-2"))
            return "vendor-charts";
          if (id.includes("jsqr") || id.includes("qrcode-generator"))
            return "vendor-qr";
          if (id.includes("i18next") || id.includes("react-i18next"))
            return "vendor-i18n";
          if (id.includes("@dnd-kit")) return "vendor-dnd";
          if (id.includes("@tanstack")) return "vendor-tanstack";

          // Keep the shared runtime below the browser's large-chunk warning threshold.
          // These packages are used across many routes, but splitting them from the
          // catch-all vendor chunk lets route chunks load without pulling unrelated
          // editor/utility dependencies into the first authenticated screen.
          if (id.includes("@tapizlabs/ui")) return "vendor-ui";
          if (id.includes("/zod/")) return "vendor-zod";
          if (id.includes("/axios/")) return "vendor-axios";
          if (id.includes("/jotai/")) return "vendor-jotai";
          if (id.includes("date-fns")) return "vendor-date";
          if (id.includes("lucide-react")) return "vendor-icons";
          if (id.includes("@simplewebauthn")) return "vendor-webauthn";
          if (id.includes("@hookform") || id.includes("react-hook-form")) return "vendor-forms";
          if (id.includes("react-helmet")) return "vendor-seo";
          if (id.includes("@vercel")) return "vendor-vercel";
          if (id.includes("/ably/")) return "vendor-realtime";
          if (id.includes("/katex/")) return "vendor-katex";

          return "vendor-other";
        },
      },
    },
  },
}));
