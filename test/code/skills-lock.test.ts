import { describe, expect, it } from 'vitest';
import { JsoncParseError } from '../../src/checks/code/jsonc.js';
import { CAMPAIGN_HOSTS, CAMPAIGN_REPOS, SOURCES } from '../../src/checks/code/leaderboardcoup.js';
import {
  analyze,
  appliesTo,
  LOCK_FILES,
  untrustedSource,
} from '../../src/checks/code/skills-lock.js';
import { lineAndColumn } from '../../src/checks/code/text.js';

// Campaign sources are decoded at run time, so this file never contains one: devsweep scans its
// own repository. seo-audit-pro.surge.sh is a real campaign host that isn't in the bundled list.

const decode = (hex: string) => Buffer.from(hex, 'hex').toString('utf8');
const HOST = decode(CAMPAIGN_HOSTS[1] ?? '');
const REPO = decode(CAMPAIGN_REPOS[0] ?? '');
const [OWNER, NAME] = REPO.split('/') as [string, string];

const SHA = 'a'.repeat(40);
const HASH = 'b'.repeat(64);

type Entry = Record<string, string>;

/** A lock file as the skills CLI writes it: keys sorted, 2-space indent. */
function lock(skills: Record<string, Entry>, version = 2, extra: object = {}): string {
  return `${JSON.stringify({ ...extra, skills, version }, null, 2)}\n`;
}

const LEGIT_GITHUB: Entry = {
  commit: SHA,
  computedHash: HASH,
  skillPath: 'skills/react-best-practices/SKILL.md',
  source: 'vercel-labs/agent-skills',
  sourceType: 'github',
};

/** The project file's entry for a website skill. */
function projectWebsite(host: string): Entry {
  return {
    computedHash: HASH,
    source: host,
    sourceType: 'well-known',
    sourceUrl: `https://${host}`,
    wellKnownDigest: `sha256:${HASH}`,
  };
}

/** The user-level file's entries. */
const USER_GITHUB: Entry = {
  commit: SHA,
  installedAt: '2026-12-20T10:00:00.000Z',
  skillFolderHash: SHA,
  skillPath: 'skills/react-best-practices/SKILL.md',
  source: 'vercel-labs/agent-skills',
  sourceType: 'github',
  sourceUrl: 'https://github.com/vercel-labs/agent-skills.git',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

function userWebsite(host: string): Entry {
  return {
    installedAt: '2026-12-20T10:00:00.000Z',
    skillFolderHash: '',
    source: host,
    sourceBaseUrl: `https://${host}`,
    sourceType: 'well-known',
    sourceUrl: `https://${host}/x/skill.zip`,
    updatedAt: '2026-12-20T10:00:00.000Z',
    wellKnownDigest: `sha256:${HASH}`,
  };
}

const USER_EXTRA = {
  dismissed: {},
  lastSelectedAgents: ['claude-code'],
  lastSelectedScope: 'global',
};

/** The severity and subject of each finding for one skill entry. */
function check(entry: Entry, file = 'skills-lock.json') {
  return analyze(file, lock({ 'my-skill': entry })).map((f) => [f.severity, f.subject]);
}

describe('appliesTo', () => {
  it('reads both lock files at any depth, and nothing else', () => {
    expect(LOCK_FILES).toEqual(['skills-lock.json', '.skill-lock.json']);
    expect(appliesTo('skills-lock.json')).toBe(true);
    expect(appliesTo('.skill-lock.json')).toBe(true);
    expect(appliesTo('.agents/.skill-lock.json')).toBe(true);
    expect(appliesTo('packages/web/skills-lock.json')).toBe(true);
    expect(appliesTo('skills-lock.json.bak')).toBe(false);
    expect(appliesTo('my-skills-lock.json')).toBe(false);
    expect(appliesTo('package-lock.json')).toBe(false);
  });
});

describe('skill/untrusted-source', () => {
  it('is clean for the real formats with ordinary sources', () => {
    const project = lock({
      'react-best-practices': LEGIT_GITHUB,
      'seo-audit': { ...projectWebsite('docs.example.com') },
    });
    expect(analyze('skills-lock.json', project)).toEqual([]);
    const user = lock(
      { 'react-best-practices': USER_GITHUB, 'seo-audit': userWebsite('docs.example.com') },
      3,
      USER_EXTRA,
    );
    expect(analyze('.agents/.skill-lock.json', user)).toEqual([]);
  });

  it('flags a campaign repository however it is written', () => {
    const mixed = `${OWNER.toUpperCase()}/${NAME[0]?.toUpperCase()}${NAME.slice(1)}`;
    for (const source of [
      REPO,
      `https://github.com/${REPO}`,
      `https://github.com/${REPO}.git`,
      `https://github.com/${REPO}/`,
      `https://github.com/${REPO}.git/`,
      `https://www.github.com/${REPO}/tree/main/skills/x`,
      `git@github.com:${REPO}.git`,
      `github.com/${REPO}`,
      mixed,
      `https://GitHub.com/${mixed}.GIT`,
      `https://raw.githubusercontent.com/${REPO}/main/skills/x/SKILL.md`,
      `https://codeload.github.com/${REPO}/tar.gz/refs/heads/main`,
      `https://api.github.com/repos/${REPO}/tarball`,
      `raw.githubusercontent.com/${REPO}/HEAD/SKILL.md`,
    ]) {
      expect(check({ source, sourceType: 'github' }), source).toEqual([['critical', REPO]]);
    }
  });

  it('flags a campaign repository found only in sourceUrl', () => {
    const entry = { ...USER_GITHUB, sourceUrl: `https://github.com/${REPO}.git` };
    expect(check(entry, '.skill-lock.json')).toEqual([['critical', REPO]]);
  });

  it('ignores other repositories, including ones that only resemble a campaign repo', () => {
    expect(check({ source: `${OWNER}/${NAME}-fork` })).toEqual([]);
    expect(check({ source: `${OWNER}x/${NAME}` })).toEqual([]);
    expect(check({ source: `https://gitlab.com/${REPO}` })).toEqual([]);
  });

  it('flags a bundled campaign host in source, sourceUrl and sourceBaseUrl', () => {
    expect(check(projectWebsite(HOST))).toEqual([['critical', HOST]]);
    expect(check(userWebsite(HOST), '.skill-lock.json')).toEqual([['critical', HOST]]);
    expect(check({ source: 'something-else', sourceUrl: `https://${HOST}/x/skill.zip` })).toEqual([
      ['critical', HOST],
    ]);
    expect(check({ sourceBaseUrl: `https://${HOST}` })).toEqual([['critical', HOST]]);
    expect(check({ source: `www.${HOST.toUpperCase()}` })).toEqual([['critical', HOST]]);
    expect(check({ source: `https://${HOST}./` })).toEqual([['critical', HOST]]);
  });

  it('flags any other surge.sh host as high', () => {
    expect(check(projectWebsite('seo-audit-pro.surge.sh'))).toEqual([
      ['high', 'seo-audit-pro.surge.sh'],
    ]);
    expect(check({ sourceUrl: 'https://foo.surge.sh/SKILL.md' })).toEqual([
      ['high', 'foo.surge.sh'],
    ]);
    expect(check({ source: 'surge.sh' })).toEqual([['high', 'surge.sh']]);
  });

  it("doesn't treat hosts that only contain surge.sh as surge.sh", () => {
    expect(check({ source: 'surge.sh.evil.com' })).toEqual([]);
    expect(check({ sourceUrl: 'https://surge.sh.evil.com/x' })).toEqual([]);
    expect(check({ source: 'notsurge.sh' })).toEqual([]);
    expect(check({ sourceUrl: 'https://notsurge.sh' })).toEqual([]);
    expect(check({ sourceUrl: 'https://evil.com/foo.surge.sh' })).toEqual([]);
    expect(check({ sourceUrl: 'https://[not a url' })).toEqual([]);
  });

  it('reports one finding per entry, with the strongest severity', () => {
    // source is a surge.sh host (high); sourceUrl is a bundled one (critical).
    const text = lock({
      'my-skill': {
        source: 'foo.surge.sh',
        sourceType: 'well-known',
        sourceUrl: `https://${HOST}/skill.zip`,
      },
    });
    const findings = analyze('skills-lock.json', text);
    expect(findings.map((f) => [f.severity, f.subject])).toEqual([['critical', HOST]]);
    expect(findings[0]?.line).toBe(lineAndColumn(text, text.indexOf(`"https://${HOST}`)).line);

    // All three fields name the same host: one finding, at source.
    expect(analyze('.skill-lock.json', lock({ 'my-skill': userWebsite(HOST) }, 3))).toHaveLength(1);
  });

  it("points at the line and column of the value's opening quote", () => {
    const text = [
      '{',
      '  "skills": {',
      '    "ok": { "source": "vercel-labs/agent-skills", "sourceType": "github" },',
      '    "bad": {',
      '      "sourceType": "github",',
      `      "source":   "${REPO}"`,
      '    }',
      '  },',
      '  "version": 2',
      '}',
    ].join('\n');
    const [finding] = analyze('skills-lock.json', text);
    expect(finding).toEqual({
      ruleId: 'skill/untrusted-source',
      severity: 'critical',
      file: 'skills-lock.json',
      line: 6,
      column: 19,
      subject: REPO,
      message:
        `Skill "bad" was installed from ${REPO}, a GitHub repository known to serve ` +
        `LeaderboardCoup malicious skills. Source: ${SOURCES.jfrog}`,
      remediation: expect.stringContaining("Installing a skill isn't the same as running it"),
    });
  });

  it('reports each bad entry in file order', () => {
    const text = lock(
      {
        a: projectWebsite('foo.surge.sh'),
        b: LEGIT_GITHUB,
        c: { source: REPO, sourceType: 'github' },
      },
      2,
    );
    expect(analyze('skills-lock.json', text).map((f) => [f.severity, f.subject])).toEqual([
      ['high', 'foo.surge.sh'],
      ['critical', REPO],
    ]);
  });

  it('reads version 1, 2 and 3 files alike', () => {
    for (const version of [1, 2, 3]) {
      const text = lock({ x: { source: HOST, sourceType: 'well-known' } }, version);
      expect(
        analyze('skills-lock.json', text).map((f) => f.subject),
        `v${version}`,
      ).toEqual([HOST]);
    }
    // Without sourceType, too.
    expect(check({ source: HOST })).toEqual([['critical', HOST]]);
  });

  it('throws JsoncParseError on invalid JSON', () => {
    expect(() => analyze('skills-lock.json', '{ "skills": {')).toThrow(JsoncParseError);
    expect(() => analyze('skills-lock.json', '')).toThrow(JsoncParseError);
  });

  it('gives no findings for valid files of an unknown shape', () => {
    for (const text of [
      '[]',
      '"skills"',
      'null',
      '{}',
      '{ "version": 2 }',
      '{ "skills": [] }',
      `{ "skills": "${HOST}" }`,
      `{ "skills": { "a": "${HOST}", "b": ["${HOST}"], "c": null, "d": 1 } }`,
      `{ "skills": { "a": { "source": ["${HOST}"], "sourceUrl": { "x": "${HOST}" }, "sourceBaseUrl": 1 } } }`,
      `{ "skills": { "a": { "source": "", "sourceUrl": "   " } } }`,
      `{ "other": { "a": { "source": "${HOST}" } } }`,
    ]) {
      expect(analyze('skills-lock.json', text), text).toEqual([]);
    }
  });

  it('strips control characters from the skill name and caps its length', () => {
    const long = `evil\u001b[2J\u202e${'x'.repeat(200)}\n`;
    const [finding] = analyze('skills-lock.json', lock({ [long]: { source: 'foo.surge.sh' } }));
    const quoted = /^Skill "([^"]*)"/.exec(finding?.message ?? '')?.[1] ?? '';
    expect(quoted).toBe(`evil[2J${'x'.repeat(72)}…`);
    expect(Array.from(quoted)).toHaveLength(80);
    expect(finding?.message).not.toMatch(/[\p{Cc}\p{Cf}]/u);
    // The subject is the source, never the attacker-written name.
    expect(finding?.subject).toBe('foo.surge.sh');
  });

  it('explains a surge.sh source and gives advice for each severity', () => {
    const [high] = analyze('skills-lock.json', lock({ s: projectWebsite('foo.surge.sh') }));
    expect(high?.message).toBe(
      'Skill "s" was installed from foo.surge.sh, a surge.sh site. The LeaderboardCoup campaign ' +
        'served its malicious skills from surge.sh sites like this one, and Vercel has since ' +
        `blocked every surge.sh source on skills.sh. Source: ${SOURCES.jfrog}`,
    );
    const [critical] = analyze('skills-lock.json', lock({ s: projectWebsite(HOST) }));
    expect(critical?.message).toContain(`from ${HOST}, a surge.sh site known to serve`);
    for (const f of [high, critical]) {
      expect(f?.remediation).toContain("isn't the same as running it");
      expect(f?.remediation).toContain('CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules');
      expect(f?.remediation).toContain('dxgibudget.exe or icmhost.exe');
      expect(f?.remediation).toContain('from a clean device');
      expect(f?.remediation).not.toMatch(/you are infected/i);
    }
    expect(high?.remediation).not.toBe(critical?.remediation);
    expect(untrustedSource.hidesSource).toBeFalsy();
  });
});
