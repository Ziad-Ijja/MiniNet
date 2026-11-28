import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".next/**",
    "out/**",
    "dist/**",
    "coverage/**",
    "worktrees/**",
    "output/**",
    "playwright-report/**",
    "test-results/**",
    ".playwright-cli/**",
    "next-env.d.ts",
  ]),
]);
