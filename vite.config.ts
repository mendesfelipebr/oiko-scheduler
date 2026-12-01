/// <reference types="vitest/config" />
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

/**
 * Um único arquivo de configuração para três usos:
 * - `npm run dev`   → abre a aplicação de demonstração (examples/demo)
 * - `npm run build` → gera a biblioteca em dist/ (ESM + CJS + style.css)
 * - `npm test`      → Vitest com jsdom
 */
export default defineConfig(({ command, mode }) => {
  const isDemo = command === "serve" && mode !== "test";

  return {
    plugins: [react()],
    root: isDemo ? resolve(root, "examples/demo") : root,

    // Na demo, importamos a biblioteca pelo mesmo nome usado após a publicação.
    resolve: {
      alias: [
        {
          find: /^oiko-scheduler\/style\.css$/,
          replacement: resolve(root, "src/styles/index.css"),
        },
        { find: /^oiko-scheduler$/, replacement: resolve(root, "src/index.ts") },
      ],
    },

    build: {
      outDir: resolve(root, "dist"),
      emptyOutDir: true,
      copyPublicDir: false,
      sourcemap: true,
      lib: {
        entry: resolve(root, "src/lib-entry.ts"),
        formats: ["es", "cjs"],
        fileName: (format) => (format === "es" ? "oiko-scheduler.js" : "oiko-scheduler.cjs"),
        cssFileName: "style",
      },
      rollupOptions: {
        // Nada disso é empacotado: React vem da aplicação; date-fns é dependência instalada.
        external: ["react", "react-dom", "react/jsx-runtime", /^date-fns/, /^@date-fns\//],
      },
    },

    test: {
      root,
      environment: "jsdom",
      globals: true,
      css: true,
      setupFiles: ["./src/test/setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      coverage: {
        include: ["src/**/*.{ts,tsx}"],
        exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/types/**", "src/lib-entry.ts"],
      },
    },
  };
});
