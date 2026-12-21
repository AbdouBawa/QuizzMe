// Shared ESLint 9 flat config for the whole monorepo. The root eslint.config.mjs only calls this.
import { defineConfig, globalIgnores } from "eslint/config";
import { baseConfigs } from "./base.mjs";
import { boundaryConfigs } from "./boundaries.mjs";
import { oxlintConfigs, sharedIgnores } from "./oxlint.mjs";
import { nextAppConfigs, reactConfigs } from "./react.mjs";

/** @param {{ rootDir: string }} options */
export function createEslintConfig({ rootDir }) {
  return defineConfig(
    globalIgnores(sharedIgnores(rootDir)),
    // Next first: its bundled typescript-eslint "recommended" must not override the strict rules.
    nextAppConfigs(),
    baseConfigs(rootDir),
    reactConfigs(),
    boundaryConfigs(rootDir),
    // Last, so ESLint skips what oxlint already checks.
    oxlintConfigs(rootDir),
  );
}
