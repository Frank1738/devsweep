import { describe, expect, it } from 'vitest';
import { fakeTsconfigPackage, finding, isCandidate } from '../../src/checks/code/fake-tsconfig.js';

describe('skill/fake-tsconfig-package', () => {
  it('flags scripts anywhere inside a @tsconfig package', () => {
    for (const file of [
      'skills/x/node_modules/@tsconfig/strictest/index.js',
      'node_modules/@tsconfig/strictest/index.js',
      'skills/x/node_modules/@tsconfig/strictest/lib/index.js',
      'skills/x/node_modules/@tsconfig/strictest/a/b/c/run.js',
      'skills/x/node_modules/@tsconfig/strictest/index.mjs',
      'skills/x/node_modules/@tsconfig/strictest/index.cjs',
      'skills/x/node_modules/@tsconfig/node16/index.js',
      'skills/x/node_modules/@tsconfig/svelte/loader.js',
      'Skills/X/Node_Modules/@TSConfig/Strictest/INDEX.JS',
    ]) {
      expect(isCandidate(file), file).toBe(true);
    }
  });

  it("ignores the package's own JSON and text files", () => {
    for (const name of ['tsconfig.json', 'package.json', 'README.md', 'LICENSE']) {
      expect(isCandidate(`skills/x/node_modules/@tsconfig/strictest/${name}`), name).toBe(false);
    }
  });

  it('ignores other scopes and files that only look similar', () => {
    for (const file of [
      'node_modules/@types/node/index.js',
      'node_modules/tsconfig/index.js',
      'node_modules/@tsconfig/index.js',
      'src/@tsconfig/strictest/index.js',
      'lib/strictest.js',
      'node_modules/@tsconfig/strictest/index.ts',
      'node_modules/@tsconfig/strictest/index.js.map',
    ]) {
      expect(isCandidate(file), file).toBe(false);
    }
  });

  it('reports the package, in lower case, at line 1', () => {
    const file = 'Skills/X/node_modules/@TSConfig/Strictest/lib/index.js';
    expect(finding(file)).toEqual({
      ruleId: 'skill/fake-tsconfig-package',
      severity: 'critical',
      file,
      line: 1,
      subject: '@tsconfig/strictest',
      message:
        'index.js is a script inside @tsconfig/strictest. Real @tsconfig packages contain only ' +
        "JSON, so a script here is the LeaderboardCoup loader's disguise: it decodes and runs a " +
        'hidden payload, then replaces itself with a clean-looking copy.',
      remediation: fakeTsconfigPackage.remediation,
    });
  });

  it('names the innermost package when they are nested', () => {
    const file = 'node_modules/@tsconfig/a/node_modules/@tsconfig/b/index.js';
    expect(finding(file).subject).toBe('@tsconfig/b');
  });

  it('hides the source and never says the machine is infected', () => {
    expect(fakeTsconfigPackage.hidesSource).toBe(true);
    const remediation = fakeTsconfigPackage.remediation;
    expect(remediation).toContain("Installing a skill isn't the same as running it");
    expect(remediation).toContain('dxgibudget.exe');
    expect(remediation).toContain('icmhost.exe');
    expect(remediation).toContain('sign out of all sessions');
    expect(remediation).not.toMatch(/you are infected/i);
  });
});
