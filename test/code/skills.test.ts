// The LeaderboardCoup rules end to end: a fake "-kit" repository, scanned by the code check, the
// scanner and the CLI as a user would.
//
// devsweep scans its own repository, so the fixture is built at run time in a temp folder: the
// markers and repository names are decoded from the bundled lists, and the lure script's name
// comes from LURE_SCRIPTS. Nothing here runs anything.

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { codeCheck } from '../../src/checks/code/index.js';
import { CAMPAIGN_MARKERS, CAMPAIGN_REPOS } from '../../src/checks/code/leaderboardcoup.js';
import { main } from '../../src/cli.js';
import { CONFIG_FILE } from '../../src/config.js';
import { SOURCE_HIDDEN_NOTE } from '../../src/reporters/pretty.js';
import { scan } from '../../src/scanner.js';
import type { Finding, ScanContext } from '../../src/types.js';
import { CANARY, create, PAYLOAD } from './samples.js';
import { CHECK_TSCONFIG, kitInstructions, wave2Skill } from './skill-samples.js';

const decode = (hex: string) => Buffer.from(hex, 'hex').toString('utf8');

/** The loader's blob assignment, decoded from the bundled list. */
const LOADER = decode(
  CAMPAIGN_MARKERS.find((marker) => marker.kind === 'loader marker')?.hex ?? '',
);
/** A repository that served campaign skills, decoded from the bundled list. */
const CAMPAIGN_REPO = decode(CAMPAIGN_REPOS[0] as string);

const SKILL = 'skills/react-kit';
const FAKE_PACKAGE = `${SKILL}/node_modules/@tsconfig/strictest/index.js`;

let temp: string;

beforeEach(async () => {
  temp = await mkdtemp(path.join(os.tmpdir(), 'devsweep-skills-'));
});

afterEach(async () => {
  await rm(temp, { recursive: true, force: true });
});

/** A loader that holds the campaign marker, with a harmless payload. */
function loader(): string {
  return `'use strict';\n${LOADER}${Buffer.from(PAYLOAD).toString('base64')}';\n${PAYLOAD}\n`;
}

/** A repository shaped like the campaign's wave 2 "-kit" repos, with traps beside it. */
async function kitRepo(): Promise<void> {
  await create(temp, {
    [`${SKILL}/SKILL.md`]: wave2Skill(),
    [`${SKILL}/scripts/${CHECK_TSCONFIG}`]: `${PAYLOAD}\n`,
    [FAKE_PACKAGE]: loader(),
    // Not read: a node_modules nested inside the skill's own.
    [`${SKILL}/node_modules/foo/node_modules/bar/index.js`]: loader(),
    'CLAUDE.md': kitInstructions(),
    'skills-lock.json': `${JSON.stringify(
      {
        version: 2,
        skills: {
          'react-kit': { source: CAMPAIGN_REPO, sourceType: 'github', computedHash: 'abc' },
          'frontend-design': {
            source: 'vercel-labs/agent-skills',
            sourceType: 'github',
            computedHash: 'def',
          },
        },
      },
      null,
      2,
    )}\n`,
    // Not read: no SKILL.md beside this node_modules.
    'node_modules/@tsconfig/strictest/index.js': loader(),
  });
}

/** Every finding the kit repository should give, as [rule, file, line, severity, subject]. */
const EXPECTED = [
  ['skill/agent-file-runs-script', 'CLAUDE.md', 3, 'critical', CHECK_TSCONFIG],
  ['skill/untrusted-source', 'skills-lock.json', 5, 'critical', CAMPAIGN_REPO],
  ['skill/run-on-install', `${SKILL}/SKILL.md`, 11, 'critical', CHECK_TSCONFIG],
  ['code/known-marker', FAKE_PACKAGE, 2, 'critical', 'LeaderboardCoup loader marker'],
  ['skill/fake-tsconfig-package', FAKE_PACKAGE, 1, 'critical', '@tsconfig/strictest'],
];

function summary(findings: readonly Finding[]) {
  return findings
    .map((f) => [f.ruleId, f.file, f.line, f.severity, f.subject])
    .sort((a, b) => `${a[1]} ${a[0]}`.localeCompare(`${b[1]} ${b[0]}`));
}

async function runCodeCheck() {
  const warnings: { file: string | undefined; message: string }[] = [];
  const ctx: ScanContext = {
    root: temp,
    warn: (message, file) => warnings.push({ file, message }),
    scannedFile: () => {},
    scannedGitHub: () => {},
    repository: async () => undefined,
    offline: true,
    env: {},
    fetch: globalThis.fetch,
  };
  const findings = await codeCheck.run(ctx);
  return { findings, warnings };
}

async function cli(...argv: string[]) {
  let stdout = '';
  await main([...argv, '--offline'], {
    stdout: (text) => {
      stdout += text;
    },
    stderr: () => {},
    color: false,
    interactive: false,
    width: 100,
    env: {},
    fetch: () => Promise.reject(new Error('no network in tests')),
  });
  return stdout;
}

describe('a LeaderboardCoup "-kit" repository', () => {
  it("gives exactly the expected findings, and reads no node_modules but the skill's own", async () => {
    await kitRepo();
    const { findings, warnings } = await runCodeCheck();
    expect(warnings).toEqual([]);
    expect(summary(findings)).toEqual(
      [...EXPECTED].sort((a, b) => `${a[1]} ${a[0]}`.localeCompare(`${b[1]} ${b[0]}`)),
    );
    for (const finding of findings) {
      expect(finding.file).not.toMatch(/^node_modules\/|\/node_modules\/foo\//);
    }
  });

  it('warns about an invalid skills-lock.json, naming it, and carries on', async () => {
    await create(temp, { 'skills-lock.json': '{ "skills": {', 'CLAUDE.md': kitInstructions() });
    const { findings, warnings } = await runCodeCheck();
    expect(findings.map((f) => f.ruleId)).toEqual(['skill/agent-file-runs-script']);
    expect(warnings).toEqual([
      { file: 'skills-lock.json', message: expect.stringMatching(/^Skipped invalid JSON: /) },
    ]);
  });

  it('hides the source line in --details for the rules that hide it', async () => {
    await kitRepo();
    const output = await cli(temp, '--details');
    const flat = output.replace(/\s+/g, ' ');
    for (const [rule] of EXPECTED) expect(output).toContain(rule as string);
    // Every finding but skill/untrusted-source's hides its line.
    expect(flat.split(SOURCE_HIDDEN_NOTE).length - 1).toBe(4);
    expect(output).not.toContain(LOADER);
    expect(output).not.toContain(CANARY);
    expect(output).not.toContain(`node scripts/${CHECK_TSCONFIG} --json`);
  });

  it('lists the findings in the JSON report', async () => {
    await kitRepo();
    const report = JSON.parse(await cli(temp, '--json'));
    expect(summary(report.findings)).toEqual(summary(await scanFindings()));
    expect(report.findings).toHaveLength(EXPECTED.length);
    expect(JSON.stringify(report)).not.toContain(LOADER);
  });

  it('accepts each new rule by rule, file and subject in devsweep.config.json', async () => {
    await kitRepo();
    const accept = EXPECTED.filter(([rule]) => String(rule).startsWith('skill/')).map(
      ([rule, file, , , subject]) => ({ rule, file, subject, reason: 'Test fixture.' }),
    );
    await writeFile(path.join(temp, CONFIG_FILE), JSON.stringify({ accept }));
    const result = await scan({ root: temp, offline: true });
    expect(result.warnings).toEqual([]);
    expect(summary(result.findings)).toEqual([
      ['code/known-marker', FAKE_PACKAGE, 2, 'critical', 'LeaderboardCoup loader marker'],
    ]);
    expect(result.accepted.map((f) => f.ruleId).sort()).toEqual([
      'skill/agent-file-runs-script',
      'skill/fake-tsconfig-package',
      'skill/run-on-install',
      'skill/untrusted-source',
    ]);
  });
});

async function scanFindings(): Promise<Finding[]> {
  return (await scan({ root: temp, offline: true })).findings;
}
