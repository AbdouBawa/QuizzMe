// The rules live in @quizzme/config (packages/config/eslint). Do not add rules here.
import { createEslintConfig } from "@quizzme/config/eslint";

export default createEslintConfig({ rootDir: import.meta.dirname });
