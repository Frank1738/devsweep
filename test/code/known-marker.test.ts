import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { analyze, appliesTo, knownMarker } from '../../src/checks/code/known-marker.js';
import {
  CAMPAIGN_MARKERS,
  type CampaignMarkerKind,
  SOURCES,
} from '../../src/checks/code/leaderboardcoup.js';
import {
  FIXED_MARKERS,
  PATTERN_MARKERS,
  SOURCE_COMMIT,
  sourceOf,
} from '../../src/checks/code/markers.js';
import { applyConfig } from '../../src/config.js';
import { CANARY, fixedMarkers, joined, markerOfKind, PAYLOAD, pad } from './samples.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The decoded text of every bundled LeaderboardCoup marker, built at run time. */
const campaignMarkers = () =>
  CAMPAIGN_MARKERS.map((entry) => ({
    kind: entry.kind,
    source: entry.source,
    text: Buffer.from(entry.hex, 'hex').toString('utf8'),
  }));

/** The first bundled LeaderboardCoup marker of a kind. */
function campaignMarkerOfKind(kind: CampaignMarkerKind): string {
  const found = campaignMarkers().find((m) => m.kind === kind);
  if (!found) throw new Error(`no LeaderboardCoup marker of kind ${kind}`);
  return found.text;
}

describe('analyze', () => {
  it.each(fixedMarkers().map((m) => [m.line, m.kind, m.text] as const))(
    'finds the marker from strong.txt line %i (%s) at its line and column',
    (_line, kind, text) => {
      const source = `const ok = 1;\nconst a = 2; ${text} more();\n`;
      expect(analyze('src/app.js', source)).toEqual([
        expect.objectContaining({
          ruleId: 'code/known-marker',
          severity: 'critical',
          file: 'src/app.js',
          line: 2,
          column: 14,
          subject: kind,
        }),
      ]);
    },
  );

  it('says what kind of marker it found, and links to its source, without quoting it', () => {
    const marker = markerOfKind('obfuscator marker');
    const [finding] = analyze('a.js', `x;${marker};${PAYLOAD}`);
    expect(finding?.message).toBe(
      "Contains a known PolinRider obfuscator marker at column 3, a string from the campaign's " +
        "malware that normal code doesn't contain. Source: " +
        sourceOf('strong.txt', FIXED_MARKERS[0]?.line ?? 0),
    );
    expect(finding?.message).not.toContain(marker);
    expect(JSON.stringify(finding)).not.toContain(CANARY);
  });

  it('gives one finding per file, at the first marker, counting the others', () => {
    const obfuscator = markerOfKind('obfuscator marker');
    const key = markerOfKind('XOR key');
    const [finding, ...rest] = analyze('a.js', `a;\n${key}\n${obfuscator}\n${obfuscator}`);
    expect(rest).toEqual([]);
    expect(finding).toMatchObject({ line: 2, column: 1, subject: 'XOR key' });
    expect(finding?.message).toContain('1 other known marker is in this file too.');
  });

  describe('patterns', () => {
    const fakeFontRun = (weight: string, prefix = 'node  ./public/fonts/') =>
      joined(prefix, 'fa-solid-', weight, '.woff2');

    it.each([
      ['node running a fake font, any weight', `"command": "${fakeFontRun('900')}"`, 13],
      ['the var z tag after padding', `x;${pad(70)}${joined('var z', " = '-12-3';")}`, 73],
      ['the var z tag after tabs', `x;${pad(266, '\t')}${joined('var z', " = '-7';")}`, 269],
      ['the global.i tag, single quotes', joined('a;', 'global.i', " = 'A11-x'"), 3],
      ['the global.i tag, double quotes', joined('a;', 'global.i', '="A9"'), 3],
    ])('finds %s', (_name, line, column) => {
      expect(analyze('a.js', line)).toEqual([
        expect.objectContaining({ line: 1, column, severity: 'critical' }),
      ]);
    });

    it.each([
      ['a script handed a font name', joined('node scripts/copy.js ', 'fa-solid-', '900.woff2')],
      ['a font weight without three digits', fakeFontRun('90')],
      ['a font path in quotes after node', joined('node "./', 'fa-solid-', '400.woff2"')],
      ['var z without padding, as in minified code', joined('x;var z', " = '-1';")],
      ['var z after 63 spaces', `x;${pad(63)}${joined('var z', " = '-1';")}`],
      ['var z without the closing quote', `x;${pad(70)}${joined('var z', " = '-1")}`],
      ['global.i set to a word', joined('global.i', " = 'Alpha'")],
      ['global.i with a three-digit number', joined('global.i', " = 'A123'")],
    ])('ignores %s', (_name, line) => {
      expect(analyze('a.js', line)).toEqual([]);
    });
  });

  it('reads a line megabytes long quickly, even full of near-matches', () => {
    const marker = markerOfKind('campaign tag');
    const long = `x;${'a'.repeat(5_000_000)}${marker}`;
    const decoys = [
      'fa-solid-'.repeat(300_000),
      joined('global', '.i').repeat(300_000),
      `${pad(70)}${joined('var z', " = '-")}`.repeat(50_000),
    ].join('');
    const started = performance.now();
    expect(analyze('a.js', long)[0]?.column).toBe(5_000_003);
    expect(analyze('a.js', decoys)).toEqual([]);
    expect(performance.now() - started).toBeLessThan(3000);
  });

  describe('LeaderboardCoup', () => {
    it.each(campaignMarkers().map((m, i) => [i, m.kind, m.text, m.source] as const))(
      'finds marker %i (%s) at its line and column, without quoting it',
      (_i, kind, text, source) => {
        const code = `const ok = 1;\nconst a = 2; ${text} more();\n`;
        const [finding, ...rest] = analyze('src/app.js', code);
        expect(rest).toEqual([]);
        expect(finding).toMatchObject({
          ruleId: 'code/known-marker',
          severity: 'critical',
          file: 'src/app.js',
          line: 2,
          column: 14,
          subject: `LeaderboardCoup ${kind}`,
        });
        expect([SOURCES.jfrog, SOURCES.safedep]).toContain(source);
        expect(finding?.message).toContain(` Source: ${source}`);
        expect(finding?.message).not.toContain(text);
        expect(finding?.remediation).not.toContain(text);
      },
    );

    it('says which campaign and kind it found, and tells the user what to check', () => {
      const host = campaignMarkerOfKind('C2 host');
      const [finding] = analyze('a.js', `x;${host};${PAYLOAD}`);
      expect(finding?.message).toBe(
        "Contains a known LeaderboardCoup C2 host at column 3, a string from the campaign's " +
          `malware that normal code doesn't contain. Source: ${SOURCES.jfrog}`,
      );
      for (const words of [
        "Installing a skill isn't the same as running it",
        'Delete the skill folder and any agent instruction files',
        '%LOCALAPPDATA%',
        'dxgibudget.exe',
        'icmhost.exe',
        'change your saved passwords and sign out of all sessions',
        'rotate developer tokens and keys',
        'reinstall Windows',
      ]) {
        expect(finding?.remediation).toContain(words);
      }
      expect(JSON.stringify(finding)).not.toContain(CANARY);
    });

    it('keeps the general remediation for PolinRider findings', () => {
      const [finding] = analyze('a.js', markerOfKind('XOR key'));
      expect(finding?.remediation).toBe(knownMarker.remediation);
    });

    it('finds the Ethereum contract in checksummed and lower case', () => {
      const contracts = campaignMarkers().filter((m) => m.kind === 'Ethereum contract');
      const lower = contracts.find((m) => m.text === m.text.toLowerCase());
      const mixed = contracts.find((m) => m.text !== m.text.toLowerCase());
      if (!lower || !mixed) throw new Error('expected both forms of the contract');
      expect(lower.text).toBe(mixed.text.toLowerCase());
      for (const contract of [lower, mixed]) {
        expect(analyze('a.js', `const to = "${contract.text}";`)).toEqual([
          expect.objectContaining({ column: 13, subject: 'LeaderboardCoup Ethereum contract' }),
        ]);
      }
    });

    it("ignores the loader's variable name without its assignment", () => {
      const name = campaignMarkerOfKind('loader marker')
        .replace(/^const /, '')
        .replace(/ = '$/, '');
      expect(name).toMatch(/^[A-Z_]+$/);
      for (const text of [
        `export { ${name} };`,
        `let ${name} = 'x';`,
        `const ${name}= 'x';`,
        `const ${name} = "x";`,
      ]) {
        expect(analyze('a.js', text), text).toEqual([]);
      }
    });

    it('gives one finding per file across both campaigns, at the earliest marker', () => {
      const polinRider = markerOfKind('C2 host');
      const leaderboardCoup = campaignMarkerOfKind('C2 host');
      const [first, ...rest] = analyze('a.js', `a;\n${leaderboardCoup}\n${polinRider}\n`);
      expect(rest).toEqual([]);
      expect(first).toMatchObject({ line: 2, column: 1, subject: 'LeaderboardCoup C2 host' });
      expect(first?.message).toContain('1 other known marker is in this file too.');

      const helper = campaignMarkerOfKind('helper name');
      const [other] = analyze('a.js', `${polinRider};${leaderboardCoup};${helper}`);
      expect(other).toMatchObject({ line: 1, column: 1, subject: 'C2 host' });
      expect(other?.message).toMatch(/^Contains a known PolinRider C2 host at column 1,/);
      expect(other?.message).toContain('2 other known markers are in this file too.');
    });

    it("isn't accepted by an acceptance written for a PolinRider marker of the same kind", () => {
      const [polinRider] = analyze('a.js', markerOfKind('C2 host'));
      const [leaderboardCoup] = analyze('a.js', campaignMarkerOfKind('C2 host'));
      if (!polinRider || !leaderboardCoup) throw new Error('expected two findings');
      expect(polinRider.subject).toBe('C2 host');
      expect(leaderboardCoup.subject).not.toBe(polinRider.subject);

      const config = {
        accept: [{ rule: 'code/known-marker', file: 'a.js', subject: 'C2 host', reason: 'test' }],
        severity: {},
      };
      const { findings, accepted } = applyConfig([polinRider, leaderboardCoup], config);
      expect(accepted.map((f) => f.subject)).toEqual(['C2 host']);
      expect(findings.map((f) => f.subject)).toEqual(['LeaderboardCoup C2 host']);
    });

    it('reads an 8 MiB line quickly, even full of near-matches', () => {
      const size = 8 * 1024 * 1024;
      const long = `x;${'a'.repeat(size)}${campaignMarkerOfKind('payload blob')}`;
      const decoys = campaignMarkers()
        .map((m) => m.text.slice(0, -1))
        .join(' ')
        .repeat(20_000);
      const started = performance.now();
      expect(analyze('a.js', long)[0]?.column).toBe(size + 3);
      expect(analyze('a.js', decoys)).toEqual([]);
      expect(performance.now() - started).toBeLessThan(3000);
    });
  });

  it("leaves the campaign's hosts in lock files and devsweep.config.json to skill/untrusted-source", () => {
    const host = campaignMarkerOfKind('campaign host');
    const text = `{ "skills": { "a": { "source": "https://${host}/a" } } }\n`;
    for (const file of ['skills-lock.json', '.agents/.skill-lock.json', 'devsweep.config.json']) {
      expect(analyze(file, text), file).toEqual([]);
    }
    expect(analyze('package.json', text)).toEqual([
      expect.objectContaining({ subject: 'LeaderboardCoup campaign host' }),
    ]);
    // Other markers are still reported there.
    const c2 = campaignMarkerOfKind('C2 host');
    expect(analyze('skills-lock.json', `{ "x": "${c2}" }\n`)).toEqual([
      expect.objectContaining({ subject: 'LeaderboardCoup C2 host' }),
    ]);
  });

  it('reports nothing for a clean file', () => {
    expect(analyze('a.js', 'export const config = { global: true };\n')).toEqual([]);
  });
});

describe('appliesTo', () => {
  it('skips only Markdown and .jsonl files, for both campaigns', () => {
    expect(appliesTo('docs/research.md')).toBe(false);
    expect(appliesTo('README.MD')).toBe(false);
    expect(appliesTo('skills/x/SKILL.md')).toBe(false);
    expect(appliesTo('.claude/projects/c--repo/0a1b2c.jsonl')).toBe(false);
    expect(appliesTo('logs/chat.JSONL')).toBe(false);
    expect(appliesTo('data.json')).toBe(true);
    expect(appliesTo('skills/x/node_modules/@tsconfig/strictest/index.js')).toBe(true);
    expect(appliesTo('notes.txt')).toBe(true);
    expect(appliesTo('public/fonts/a.woff2')).toBe(true);
  });
});

describe('the bundled marker list', () => {
  it('holds valid, distinct entries, none containing another', () => {
    const texts = fixedMarkers().map((m) => m.text);
    expect(texts.length).toBeGreaterThan(40);
    expect(new Set(texts).size).toBe(texts.length);
    for (const text of texts) {
      expect(text.length).toBeGreaterThanOrEqual(6);
      expect(text).toBe(text.trim());
      expect(texts.filter((other) => other !== text && text.includes(other))).toEqual([]);
    }
  });

  it('links every entry to its line at a fixed commit', () => {
    expect(SOURCE_COMMIT).toMatch(/^[0-9a-f]{40}$/);
    expect(sourceOf('strong.txt', 5)).toBe(
      `https://github.com/meSingh/polinrider-scanner/blob/${SOURCE_COMMIT}/ioc/strong.txt#L5`,
    );
    for (const entry of [...FIXED_MARKERS, ...PATTERN_MARKERS]) {
      expect(entry.line).toBeGreaterThan(0);
    }
  });

  it("keeps meSingh's MIT copyright notice in the data file", async () => {
    const source = await readFile(path.join(REPO, 'src/checks/code/markers.ts'), 'utf8');
    expect(source).toContain('Copyright (c) 2026 Mandeep Singh');
    expect(source).toContain('THE SOFTWARE IS PROVIDED "AS IS"');
  });

  it('does not make devsweep flag its own source', async () => {
    for (const file of [
      'src/checks/code/markers.ts',
      'src/checks/code/known-marker.ts',
      'test/code/known-marker.test.ts',
      'test/code/samples.ts',
      'src/checks/code/leaderboardcoup.ts',
      'test/code/leaderboardcoup.test.ts',
    ]) {
      const source = await readFile(path.join(REPO, file), 'utf8');
      expect(analyze(file, source), file).toEqual([]);
    }
  });
});
