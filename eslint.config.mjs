import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Manual test scripts under server/ poke at loosely typed protocol messages.
  { files: ["server/**/*.ts"], rules: { "@typescript-eslint/no-explicit-any": "off" } },
  // Piece art is tiny static SVG served as-is by the static export: next/image would only add a wrapper and no optimisation.
  { files: ["src/components/Board.tsx", "src/components/Dice.tsx"], rules: { "@next/next/no-img-element": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
