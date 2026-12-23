import { createFinding, type Finding, type Rule } from '../../types.js';
import { baseName, extensionOf } from './text.js';

export const fakeTsconfigPackage: Rule = {
  id: 'skill/fake-tsconfig-package',
  title: 'Script inside a @tsconfig package',
  severity: 'critical',
  hidesSource: true,
  description:
    'Every published @tsconfig/* package (such as @tsconfig/strictest) contains only JSON: ' +
    'tsconfig.json, package.json, README.md and LICENSE. The LeaderboardCoup campaign ships ' +
    'malicious agent skills with a fake node_modules/@tsconfig/strictest/index.js that decodes ' +
    'and runs a hidden payload, then overwrites itself with a clean-looking copy. So a .js, .mjs ' +
    'or .cjs file in a @tsconfig package is critical, even when it looks harmless.',
  remediation:
    "Installing a skill isn't the same as running it, but don't run this skill or any of its " +
    'scripts. Delete the whole skill folder, and any agent instruction files that came with it ' +
    '(CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules). Then check %LOCALAPPDATA% for ' +
    'dxgibudget.exe or icmhost.exe. If either is there, treat this machine as compromised: from ' +
    'a clean device, change your saved passwords and sign out of all sessions, rotate your ' +
    'developer tokens and keys, and reinstall Windows.',
};

const SCRIPT_EXTENSIONS = new Set(['js', 'mjs', 'cjs']);

/**
 * The `@tsconfig/<name>` package a file sits in, lower case, or undefined when it isn't inside
 * one. Path parts are compared ignoring case, as Windows does. When packages are nested, the
 * innermost one wins: that's the package the file belongs to.
 */
function packageName(file: string): string | undefined {
  const parts = file.toLowerCase().split('/');
  // The package folder must be followed by at least the file itself.
  for (let i = parts.length - 4; i >= 0; i--) {
    if (parts[i] === 'node_modules' && parts[i + 1] === '@tsconfig' && parts[i + 2]) {
      return `@tsconfig/${parts[i + 2]}`;
    }
  }
  return undefined;
}

/**
 * True for a .js, .mjs or .cjs file at any depth inside `node_modules/@tsconfig/<name>/`. Decided
 * by the path alone, so it works for binary and very large files too.
 */
export function isCandidate(file: string): boolean {
  return SCRIPT_EXTENSIONS.has(extensionOf(file)) && packageName(file) !== undefined;
}

/** A finding for a script inside a @tsconfig package, found by its path alone. */
export function finding(file: string): Finding {
  const name = packageName(file) ?? '@tsconfig';
  return createFinding(fakeTsconfigPackage, {
    file,
    // The whole file is the problem. SARIF needs a line, and GitHub shows the alert there.
    at: { line: 1 },
    subject: name,
    message:
      `${baseName(file)} is a script inside ${name}. Real @tsconfig packages contain only JSON, ` +
      "so a script here is the LeaderboardCoup loader's disguise: it decodes and runs a hidden " +
      'payload, then replaces itself with a clean-looking copy.',
  });
}
