import { readdirSync } from "node:fs";
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import eslintReact from "@eslint-react/eslint-plugin";
import { createNodeResolver, importX } from "eslint-plugin-import-x";
import { defineConfig, globalIgnores } from "eslint/config";

// One zone per feature: it may use another feature only through its components
// or hooks.
const features = readdirSync(`${import.meta.dirname}/src/features`, {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const otherFeatureZones = features.map((feature) => ({
  target: `src/features/${feature}/**`,
  from: `src/features/!(${feature})/**`,
  except: ["src/features/*/components/**", "src/features/*/hooks/**"],
  message: "A feature uses another only through its components or hooks.",
}));

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { globals: globals.browser },
  },
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // The JavaScript config files are in no tsconfig, so they get no types.
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  eslintReact.configs["recommended-typescript"],
  // The import rules of docs/architecture.md, "Web structure".
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "import-x": importX },
    settings: {
      "import-x/resolver-next": [
        createNodeResolver({ extensions: [".ts", ".tsx", ".d.ts", ".js"] }),
      ],
    },
    rules: {
      "import-x/no-restricted-paths": [
        "error",
        {
          basePath: import.meta.dirname,
          zones: [
            {
              target: ["src/core/**", "src/shared/**"],
              from: "src/features/**",
              message: "core/ and shared/ import nothing from the features.",
            },
            {
              target: "src/App.tsx",
              from: "src/features/**",
              except: ["src/features/*/pages/**"],
              message: "The router imports only the features' pages.",
            },
            ...otherFeatureZones,
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["src/features/*/game/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "phaser", message: "Only game/ imports Phaser." }] },
      ],
    },
  },
]);
