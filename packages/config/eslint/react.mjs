// React, Next.js, accessibility and "no text in JSX" for every place that renders UI.
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import i18next from "eslint-plugin-i18next";

/** Every place that renders UI. JSX text there must come from translations. */
export const UI_FILES = ["apps/web/src/**", "packages/ui/src/**", "packages/quizzes/*/src/view/**"];

// eslint-config-next targets a Next.js project root. basePath scopes all of it (rules, file globs
// and its .next ignores) to the web app.
const nextConfigs = [...nextCoreWebVitals, ...nextTypescript].map((config) => ({
  ...config,
  basePath: "apps/web",
}));

export function nextAppConfigs() {
  return [
    nextConfigs,
    {
      name: "quizzme/next/settings",
      basePath: "apps/web",
      settings: { next: { rootDir: "apps/web/" } },
    },
  ];
}

// Reuse the plugin objects that eslint-config-next registers (it wraps jsx-a11y), otherwise ESLint
// refuses to redefine the plugin for apps/web files.
/**
 * @param {string} name
 * @returns {import("eslint").ESLint.Plugin}
 */
function nextPlugin(name) {
  const plugin = nextCoreWebVitals.find((config) => config.plugins?.[name])?.plugins?.[name];
  if (!plugin) throw new Error(`eslint-config-next no longer provides the plugin ${name}`);
  return plugin;
}
const reactHooks = nextPlugin("react-hooks");
const jsxA11y = nextPlugin("jsx-a11y");

/**
 * @param {import("eslint").ESLint.Plugin} plugin
 * @param {string} name
 * @returns {import("eslint").Linter.RulesRecord}
 */
function recommendedRules(plugin, name) {
  const config = /** @type {Record<string, { rules?: import("eslint").Linter.RulesRecord }>} */ (
    plugin.configs
  )[name];
  return config?.rules ?? {};
}

/** @returns {import("eslint").Linter.Config[]} */
export function reactConfigs() {
  return [
    {
      name: "quizzme/react/hooks-a11y",
      files: UI_FILES,
      plugins: { "react-hooks": reactHooks, "jsx-a11y": jsxA11y },
      rules: {
        ...recommendedRules(reactHooks, "recommended"),
        ...recommendedRules(jsxA11y, "recommended"),
        "react-hooks/exhaustive-deps": "error",
      },
    },
    {
      name: "quizzme/react/i18n",
      files: UI_FILES,
      plugins: { i18next },
      rules: /** @type {import("eslint").Linter.RulesRecord} */ ({
        "i18next/no-literal-string": ["error", { mode: "jsx-text-only" }],
      }),
    },
  ];
}
