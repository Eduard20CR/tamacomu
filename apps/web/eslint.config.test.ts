// @vitest-environment node
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

// Lints the given code as if it were the file at `filePath` in this project,
// with the project's own ESLint config, as `npm run lint` does. The files need
// not exist: the type-aware rules are turned off here, because TypeScript only
// knows the files on disk, and the import rules need no types.
const eslint = new ESLint({
  cwd: import.meta.dirname,
  overrideConfig: [tseslint.configs.disableTypeChecked],
});

async function ruleIds(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.map((message) => message.ruleId);
}

const IMPORT_RULE = "import-x/no-restricted-paths";
const PHASER_RULE = "no-restricted-imports";

describe("the import rules of docs/architecture.md", () => {
  it.each([
    [
      "shared/ imports something from features/",
      "src/shared/Widget.ts",
      'export { ParkPage } from "../features/park/pages/ParkPage";',
      IMPORT_RULE,
    ],
    [
      "core/ imports something from features/",
      "src/core/feature.ts",
      'export { useStatus } from "../features/api-status/hooks/useStatus";',
      IMPORT_RULE,
    ],
    [
      "the router file imports a feature's component",
      "src/App.tsx",
      'export { ParkGame } from "./features/park/components/ParkGame";',
      IMPORT_RULE,
    ],
    [
      "a feature imports another feature's api/",
      "src/features/park/components/Status.ts",
      'export { getStatus } from "../../api-status/api/getStatus";',
      IMPORT_RULE,
    ],
    [
      "a feature imports another feature's game/",
      "src/features/api-status/components/Park.ts",
      'export { ParkScene } from "../../park/game/ParkScene";',
      IMPORT_RULE,
    ],
    [
      "a file outside game/ imports phaser",
      "src/features/park/components/Scene.ts",
      'export { default as Phaser } from "phaser";',
      PHASER_RULE,
    ],
  ])("fail when %s", async (_rule, filePath, code, ruleId) => {
    expect(await ruleIds(filePath, code)).toContain(ruleId);
  });

  it.each([
    [
      "the router file imports a feature's page",
      "src/App.tsx",
      'export { ParkPage } from "./features/park/pages/ParkPage";',
    ],
    [
      "a feature imports another feature's components or hooks",
      "src/features/park/components/Status.ts",
      'export { ApiStatus } from "../../api-status/components/ApiStatus";\n' +
        'export { useStatus } from "../../api-status/hooks/useStatus";',
    ],
    [
      "a feature imports its own api/",
      "src/features/api-status/hooks/useOtherStatus.ts",
      'export { getStatus } from "../api/getStatus";',
    ],
    [
      "game/ imports phaser",
      "src/features/park/game/OtherScene.ts",
      'export { default as Phaser } from "phaser";',
    ],
  ])("pass when %s", async (_rule, filePath, code) => {
    const ids = await ruleIds(filePath, code);
    expect(ids).not.toContain(IMPORT_RULE);
    expect(ids).not.toContain(PHASER_RULE);
  });
});
