import {
  createFinding,
  type Finding,
  type Position,
  type Rule,
  type Severity,
} from '../../types.js';
import { field, parseJsonc } from './jsonc.js';
import { CAMPAIGN_HOSTS, CAMPAIGN_REPOS, SOURCES } from './leaderboardcoup.js';
import { baseName } from './text.js';

export const untrustedSource: Rule = {
  id: 'skill/untrusted-source',
  title: 'Skill installed from a LeaderboardCoup source',
  severity: 'critical',
  description:
    'The skills CLI records where each agent skill came from in skills-lock.json (in a project) ' +
    'and .skill-lock.json (for the user). The LeaderboardCoup campaign served malicious skills ' +
    'from surge.sh sites and GitHub repositories, which tell the coding agent to run a bundled ' +
    'script that drops a Windows infostealer. A skill from a source named in the published ' +
    'research is critical. A skill from any other surge.sh site is high: the campaign used many ' +
    'more than are published, and Vercel has since blocked every surge.sh source on skills.sh.',
  remediation:
    "Installing a skill isn't the same as running it, but don't run the skill or any of its " +
    'scripts. Delete its folder and its entry in the lock file, and any agent instruction files ' +
    'that came with it (CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules). Then check ' +
    '%LOCALAPPDATA% for dxgibudget.exe or icmhost.exe. If either is there, treat this machine as ' +
    'compromised: from a clean device, change your saved passwords and sign out of all ' +
    'sessions, rotate your developer tokens and keys, and reinstall Windows.',
};

/** The project lock file, then the user-level one in ~/.agents/ or $XDG_STATE_HOME/skills/. */
export const LOCK_FILES: readonly string[] = ['skills-lock.json', '.skill-lock.json'];

/** The fields of a lock-file entry that can name a source, most telling first. */
const SOURCE_FIELDS = ['source', 'sourceUrl', 'sourceBaseUrl'] as const;

const decode = (hex: string) => Buffer.from(hex, 'hex').toString('utf8');
const HOSTS: ReadonlySet<string> = new Set(CAMPAIGN_HOSTS.map(decode));
const REPOS: ReadonlySet<string> = new Set(CAMPAIGN_REPOS.map(decode));

const MAX_NAME_IN_MESSAGE = 80;

/** `git@github.com:owner/repo.git`, the SSH form of a GitHub address. */
const GITHUB_SSH = /^git@github\.com:(.+)$/i;
/**
 * Hosts that serve a GitHub repository's files under `/owner/repo/...`, like github.com itself.
 * api.github.com uses `/repos/owner/repo`.
 */
const GITHUB_HOSTS: ReadonlySet<string> = new Set([
  'github.com',
  'raw.githubusercontent.com',
  'codeload.github.com',
]);

/** A URL with a scheme, such as https:// or git+https://. */
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

const SEVERITY_ORDER: Record<Severity, number> = { critical: 3, high: 2, medium: 1, low: 0 };

export function appliesTo(file: string): boolean {
  return LOCK_FILES.includes(baseName(file));
}

/** A source written in a lock file, normalised: a GitHub `owner/repo` or a host. */
type Source = { kind: 'repo' | 'host'; name: string };

interface Match {
  source: Source;
  severity: Severity;
  at: Position;
}

/**
 * One finding per skill installed from a campaign source, at the line and column of the most
 * telling field's value. Throws JsoncParseError on invalid JSON; the caller turns that into a
 * warning. A valid file of an unknown shape gives no findings.
 */
export function analyze(file: string, text: string): Finding[] {
  const skills = field(parseJsonc(text), 'skills')?.value;
  if (skills?.kind !== 'object') return [];

  const findings: Finding[] = [];
  for (const { key, value: skill } of skills.entries) {
    if (skill.kind !== 'object') continue;
    let best: Match | undefined;
    for (const name of SOURCE_FIELDS) {
      const value = field(skill, name)?.value;
      if (value?.kind !== 'string') continue;
      const source = normalise(value.value);
      const severity = source && severityOf(source);
      // Fields are in order of preference, so only a stronger severity replaces a match.
      if (
        source &&
        severity &&
        (!best || SEVERITY_ORDER[severity] > SEVERITY_ORDER[best.severity])
      ) {
        best = { source, severity, at: { line: value.line, column: value.column } };
      }
    }
    if (best) findings.push(toFinding(file, key, best));
  }
  return findings;
}

function toFinding(file: string, skillName: string, match: Match): Finding {
  const name = `Skill "${displayName(skillName)}"`;
  const { source, severity } = match;
  const known = severity === 'critical';
  const what = known
    ? source.kind === 'repo'
      ? 'a GitHub repository known to serve LeaderboardCoup malicious skills'
      : 'a surge.sh site known to serve LeaderboardCoup malicious skills'
    : 'a surge.sh site. The LeaderboardCoup campaign served its malicious skills from surge.sh ' +
      'sites like this one, and Vercel has since blocked every surge.sh source on skills.sh';
  const check =
    'Then check %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe. If either is there, treat ' +
    'this machine as compromised: from a clean device, change your saved passwords and sign ' +
    'out of all sessions, rotate your developer tokens and keys, and reinstall Windows.';
  const remove =
    "Delete the skill's folder and its entry in this lock file, and any agent instruction " +
    'files that came with it (CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules).';
  return createFinding(untrustedSource, {
    file,
    at: match.at,
    subject: source.name,
    severity,
    message: `${name} was installed from ${source.name}, ${what}. Source: ${SOURCES.jfrog}`,
    remediation: known
      ? "Installing a skill isn't the same as running it, but don't run this skill or any of " +
        `its scripts. ${remove} ${check}`
      : "This site isn't on devsweep's list of known campaign sources, which holds only the " +
        'ones named in the published research. Unless you know and trust it, treat the skill ' +
        "as malicious: installing it isn't the same as running it, but don't run it or any of " +
        `its scripts. ${remove} ${check}`,
  });
}

/** The campaign severity of a normalised source, or undefined when it isn't suspicious. */
function severityOf(source: Source): Severity | undefined {
  if (source.kind === 'repo') return REPOS.has(source.name) ? 'critical' : undefined;
  if (HOSTS.has(source.name)) return 'critical';
  if (source.name === 'surge.sh' || source.name.endsWith('.surge.sh')) return 'high';
  return undefined;
}

/**
 * Reads a lock file's source value: `owner/repo`, a GitHub URL (with or without `.git`, a
 * trailing slash or more path, including raw.githubusercontent.com, codeload.github.com and
 * api.github.com/repos URLs), a website URL, or a bare host. Returns a lower-case `owner/repo`
 * for GitHub, a lower-case host without `www.` for anything else, or undefined.
 */
function normalise(raw: string): Source | undefined {
  const value = raw.trim();
  if (value === '') return undefined;

  const ssh = GITHUB_SSH.exec(value);
  if (ssh) return repoFromPath(ssh[1] ?? '');

  if (HAS_SCHEME.test(value)) return fromUrl(value);

  // No scheme. A first part with a dot is a host (GitHub owners can't contain dots), else it is
  // the CLI's `owner/repo` shorthand.
  const first = value.split('/', 1)[0] ?? '';
  if (first.includes('.')) return fromUrl(`https://${value}`);
  return repoFromPath(value);
}

/** A GitHub repository from a URL on one of GitHub's hosts, else the URL's host. */
function fromUrl(value: string): Source | undefined {
  const url = parseUrl(value);
  if (!url) return undefined;
  const host = normaliseHost(url.hostname);
  if (GITHUB_HOSTS.has(host)) return repoFromPath(url.pathname);
  if (host === 'api.github.com' && url.pathname.startsWith('/repos/')) {
    return repoFromPath(url.pathname.slice('/repos'.length));
  }
  return { kind: 'host', name: host };
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}

/** Lower case, without a leading `www.` or the trailing dot of a fully qualified name. */
function normaliseHost(host: string): string {
  return host
    .toLowerCase()
    .replace(/\.+$/, '')
    .replace(/^www\./, '');
}

/** `owner/repo` from a path such as `/owner/repo.git/` or `owner/repo/tree/main`. */
function repoFromPath(path: string): Source | undefined {
  const [owner, repo] = path.split('/').filter((part) => part !== '');
  if (!owner || !repo) return undefined;
  // `@skill`, `#ref` and `?query` aren't part of a repository name.
  const name = repo.replace(/[@#?].*$/, '').replace(/\.git$/i, '');
  if (name === '') return undefined;
  return { kind: 'repo', name: `${owner}/${name}`.toLowerCase() };
}

/**
 * A skill's name as shown in a message. The name is written by whoever published the skill, so
 * control and formatting characters (which could rewrite the terminal or reorder text) are
 * removed, and long names are cut short.
 */
function displayName(name: string): string {
  const clean = Array.from(name.replace(/[\p{Cc}\p{Cf}]/gu, ''));
  return clean.length > MAX_NAME_IN_MESSAGE
    ? `${clean.slice(0, MAX_NAME_IN_MESSAGE - 1).join('')}…`
    : clean.join('');
}
