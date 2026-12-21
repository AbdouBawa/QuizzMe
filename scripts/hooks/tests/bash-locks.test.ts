import { describe, expect, test } from "vitest";
import { bash } from "./run-guard";

const BLOCKED = [
  "git commit --no-verify -m x",
  "git commit -m x --no-verify",
  "git commit -n -m x",
  "git commit -nm x",
  "git commit -an",
  "git commit -a -n",
  "git commit --amend -n",
  "git add . && git commit -n -m x",
  'bash -c "git commit -n -m x"',
  "HUSKY=0 git commit -m x",
  "export HUSKY=0",
  "env HUSKY=0 npm test",
  "git config core.hooksPath /dev/null",
  "git -c core.hooksPath=/dev/null commit -m x",
  "npm install --legacy-peer-deps",
  "npm install --force",
  "npm i -f left-pad",
  "npm ci --force",
  "git push --force origin main",
  "git push -f",
  "git push origin +main",
  "git push --force-with-lease",
  "sed -i '' 's/error/off/' eslint.config.mjs",
  "echo 'x' > tsconfig.json",
  "echo '{}' >> packages/config/eslint/base.mjs",
  "tee .oxlintrc.json < /dev/null",
  "rm .husky/pre-commit",
  "mv foo.json tsconfig.base.json",
  "cp /tmp/x .claude/settings.json",
  "sed -i s/a/b/ scripts/hooks/guard.mjs",
];

const ALLOWED = [
  "head -n 5 README.md",
  "git log -n 5",
  'git commit -m "fix: x"',
  'git commit -m "docs: note about -n flag"',
  "git commit -am wip",
  "git commit --amend",
  "git config --get core.hooksPath",
  "git push origin main",
  "git push -u origin feature",
  "npm install",
  "npm install left-pad",
  "npm run lint",
  "cat tsconfig.json 2>/dev/null",
  "git diff eslint.config.mjs > /private/tmp/claude-501/s/049757852380/scratchpad/x.diff",
  "npm run typecheck 2>&1",
  "npm run lint > /dev/null",
  "cp eslint.config.mjs /tmp/backup.mjs",
  "grep -rn HUSKY docs",
  "ls -la",
];

describe("Bash locks", () => {
  test.each(BLOCKED)("blocks: %s", (command) => {
    const result = bash(command);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("GESPERRT");
  });

  test.each(ALLOWED)("allows: %s", (command) => {
    expect(bash(command).status).toBe(0);
  });

  test("heredoc text written to a file is not a command", () => {
    expect(bash("cat > /tmp/note.txt <<'EOF'\ngit commit -n\nEOF").status).toBe(0);
  });
});
