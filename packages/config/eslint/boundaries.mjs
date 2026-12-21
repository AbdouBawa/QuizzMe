// Package boundaries from docs/ARCHITECTURE.md ("Wie die Pakete zusammenhängen").
// Every area gets exactly ONE merged no-restricted-imports rule: two blocks with the same rule
// for one file would overwrite each other in flat config, so all patterns are built here.
import { readdirSync } from "node:fs";
import { join } from "node:path";

/** @typedef {{ regex: string, message: string, allowTypeImports?: boolean }} ImportBan */

const MUI_MESSAGE = "MUI only inside packages/ui. Use the building blocks from @quizzme/ui.";
const UI_LIBS = [
  { regex: "^@mui/", message: MUI_MESSAGE },
  { regex: "^@emotion/", message: "Styling engine only inside packages/ui." },
];
const CONVEX = [
  { regex: "^convex(/|$)", message: "Convex only in packages/backend and apps/web/src/convex." },
  { regex: "^@convex-dev/", message: "Convex only in packages/backend and apps/web/src/convex." },
];
const BACKEND = [
  {
    regex: "^@quizzme/backend(/|$)",
    message: "The web app talks to Convex only through apps/web/src/convex.",
  },
];
const PURE = [
  { regex: "^react(-dom)?(/|$)", message: "Pure logic must not depend on React." },
  { regex: "^next(/|$)", message: "Pure logic must not depend on Next.js." },
  { regex: "^next-intl(/|$)", message: "Pure logic must not depend on next-intl." },
  ...UI_LIBS,
  ...CONVEX,
];
const VIEW_ENTRY = {
  regex: "^@quizzme/quiz-[a-z-]+/view(/|$)",
  message: "Logic code imports only quiz logic entries, never /view (it would pull in React).",
};
/** Relative imports that reach a view folder (`./view`, `../view/x`, `../../view`). */
const VIEW_RELATIVE = {
  regex: "^\\.{1,2}/(?:.*/)?view(?:/|$)",
  message: "Logic code never imports the view folder (it would pull in React).",
};
const PARENT_RELATIVE = {
  regex: "^\\.\\./",
  message: "Inside a feature use ./ for siblings and the @/ alias for everything else.",
};

/** DOM globals that pure logic and Convex functions must not touch. */
export const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "requestAnimationFrame",
  "HTMLElement",
  "customElements",
].map((name) => ({ name, message: "No browser globals in pure logic or on the server." }));

const QUIZ = "quiz-(?!core(?:/|$))[a-z-]+";

/**
 * Builds one no-restricted-imports rule from the allowed @quizzme edges and extra bans.
 * @param {{ allow?: string[], typeOnly?: string[], bans?: ImportBan[] }} area
 * @returns {import("eslint").Linter.RulesRecord}
 */
export function restrictedImports({ allow = [], typeOnly = [], bans = [] }) {
  const permitted = [...allow, ...typeOnly];
  /** @type {ImportBan[]} */
  const patterns = [
    {
      regex:
        permitted.length > 0 ? `^@quizzme/(?!(?:${permitted.join("|")})(?:/|$))` : "^@quizzme/",
      message: "Not an allowed package edge (docs/ARCHITECTURE.md).",
    },
    ...bans,
  ];
  if (typeOnly.length > 0) {
    patterns.push({
      regex: `^@quizzme/(?:${typeOnly.join("|")})(?:/|$)`,
      allowTypeImports: true,
      message: "Only type imports are allowed along this edge (docs/ARCHITECTURE.md).",
    });
  }
  return { "@typescript-eslint/no-restricted-imports": ["error", { patterns }] };
}

const WEB_BASE = {
  allow: ["ui", QUIZ, "quiz-core", "geo-data"],
  bans: [...UI_LIBS, ...CONVEX, ...BACKEND],
};

/** @param {string} rootDir */
function featureNames(rootDir) {
  const dir = join(rootDir, "apps/web/src/features");
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/**
 * @param {string} rootDir
 * @returns {import("eslint").Linter.Config[]}
 */
function webBlocks(rootDir) {
  const layout = "apps/web/src/app/\\[locale\\]/layout.tsx";
  const features = featureNames(rootDir).map((name) => ({
    name: `quizzme/boundaries/web-feature-${name}`,
    files: [`apps/web/src/features/${name}/**`],
    rules: restrictedImports({
      ...WEB_BASE,
      bans: [
        ...WEB_BASE.bans,
        PARENT_RELATIVE,
        {
          regex: `^@/features/(?!${name}(?:/|$))`,
          message: "Features must not import other features.",
        },
      ],
    }),
  }));
  return [
    {
      name: "quizzme/boundaries/web",
      files: ["apps/web/**"],
      ignores: ["apps/web/src/convex/**", "apps/web/src/features/**", layout],
      rules: restrictedImports(WEB_BASE),
    },
    {
      // The root layout hosts the MUI integration for the App Router (docs/ARCHITECTURE.md).
      name: "quizzme/boundaries/web-root-layout",
      files: [layout],
      rules: restrictedImports({
        ...WEB_BASE,
        bans: [
          { regex: "^@mui/(?!material-nextjs/)", message: MUI_MESSAGE },
          ...CONVEX,
          ...BACKEND,
        ],
      }),
    },
    {
      name: "quizzme/boundaries/web-convex",
      files: ["apps/web/src/convex/**"],
      rules: restrictedImports({ allow: [...WEB_BASE.allow, "backend"], bans: UI_LIBS }),
    },
    ...features,
  ];
}

/**
 * @param {string} rootDir
 * @returns {import("eslint").Linter.Config[]}
 */
export function boundaryConfigs(rootDir) {
  /** @type {import("eslint").Linter.RulesRecord} */
  const pureGlobals = { "no-restricted-globals": ["error", ...DOM_GLOBALS] };
  return [
    {
      name: "quizzme/boundaries/quiz-core",
      files: ["packages/quiz-core/**"],
      rules: { ...restrictedImports({ bans: PURE }), ...pureGlobals },
    },
    {
      name: "quizzme/boundaries/geo-data",
      files: ["packages/geo-data/**"],
      rules: { ...restrictedImports({ typeOnly: ["quiz-core"], bans: PURE }), ...pureGlobals },
    },
    {
      name: "quizzme/boundaries/quiz-logic",
      files: ["packages/quizzes/*/**"],
      ignores: ["packages/quizzes/*/src/view/**"],
      rules: {
        ...restrictedImports({
          allow: ["quiz-core", "geo-data"],
          bans: [...PURE, VIEW_ENTRY, VIEW_RELATIVE],
        }),
        ...pureGlobals,
      },
    },
    {
      // Tests may import view helpers relatively to test them; the other logic bans stay.
      name: "quizzme/boundaries/quiz-tests",
      files: ["packages/quizzes/*/tests/**"],
      rules: restrictedImports({ allow: ["quiz-core", "geo-data"], bans: [...PURE, VIEW_ENTRY] }),
    },
    {
      name: "quizzme/boundaries/quiz-view",
      files: ["packages/quizzes/*/src/view/**"],
      rules: restrictedImports({
        allow: ["ui"],
        typeOnly: ["quiz-core"],
        bans: [
          ...UI_LIBS,
          ...CONVEX,
          { regex: "^next(/|$)", message: "Quiz views stay framework-neutral." },
        ],
      }),
    },
    {
      name: "quizzme/boundaries/ui",
      files: ["packages/ui/**"],
      rules: restrictedImports({ bans: CONVEX }),
    },
    {
      name: "quizzme/boundaries/config",
      files: ["packages/config/**"],
      rules: restrictedImports({}),
    },
    {
      name: "quizzme/boundaries/backend",
      files: ["packages/backend/**"],
      rules: {
        ...restrictedImports({
          allow: [QUIZ, "quiz-core", "geo-data"],
          bans: [VIEW_ENTRY, ...PURE.filter((ban) => !ban.regex.includes("convex"))],
        }),
        ...pureGlobals,
      },
    },
    ...webBlocks(rootDir),
  ];
}
