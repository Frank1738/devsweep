import { CONFIG_FILE } from '../../config.js';
import { count, plural } from '../../format.js';
import { createFinding, type Finding, type Rule } from '../../types.js';
import { CAMPAIGN_MARKERS } from './leaderboardcoup.js';
import { FIXED_MARKERS, PATTERN_MARKERS, sourceOf } from './markers.js';
import { LOCK_FILES } from './skills-lock.js';
import { baseName, extensionOf, lineAndColumn } from './text.js';

export const knownMarker: Rule = {
  id: 'code/known-marker',
  title: 'Known malware marker',
  severity: 'critical',
  hidesSource: true,
  description:
    'The file contains a string proven to come from a known malware campaign. PolinRider: an ' +
    'obfuscator marker, a campaign tag, an XOR key, a wallet address or another indicator, from ' +
    'meSingh/polinrider-scanner (MIT license). LeaderboardCoup, the malicious agent skills ' +
    "listed on skills.sh: a loader or dropper string, one of the campaign's hosts or its " +
    "Ethereum contract, from JFrog's and SafeDep's research. Normal code doesn't contain these, " +
    'so a match means the file is very likely malicious. Both lists are bundled with devsweep, ' +
    'so it works offline. The campaigns change their markers often, so code/hidden-padding and ' +
    'the skill/* rules are what catch new variants. Markdown and .jsonl files are skipped, since ' +
    "security write-ups and chat history (such as Claude Code's .claude/projects/*.jsonl) quote " +
    "these strings. In a skills lock file and devsweep.config.json, the campaign's hosts are " +
    'left to skill/untrusted-source.',
  remediation:
    "Don't build, run or open the project in your editor, and don't let a coding agent use it, " +
    'until it is cleaned. Remove the injected code or the malicious skill, check git history for ' +
    'when and how it was added, and check the other files that came with it. If you built or ran ' +
    "the project, or an agent ran the skill's scripts, treat your machine as compromised: rotate " +
    'tokens and passwords from a clean device. If the file is a security tool or a list of ' +
    'indicators, accept the finding in devsweep.config.json.',
};

/** What to do about a LeaderboardCoup marker, which arrives in an agent skill. */
const LEADERBOARDCOUP_REMEDIATION =
  "Installing a skill isn't the same as running it: the harm starts when the agent runs the " +
  "skill's script. Delete the skill folder and any agent instruction files that came with it " +
  '(such as CLAUDE.md or AGENTS.md). Then check %LOCALAPPDATA% for dxgibudget.exe or ' +
  'icmhost.exe. If either is there, the infostealer ran: from a clean device, change your saved ' +
  'passwords and sign out of all sessions, rotate developer tokens and keys, and reinstall ' +
  'Windows. If the file is a security tool or a list of indicators, accept the finding in ' +
  'devsweep.config.json.';

/** Write-ups and chat history quote the markers, so Markdown and .jsonl files are left out. */
const SKIPPED_EXTENSIONS = new Set(['md', 'jsonl']);

export function appliesTo(file: string): boolean {
  return !SKIPPED_EXTENSIONS.has(extensionOf(file));
}

interface Marker {
  campaign: 'PolinRider' | 'LeaderboardCoup';
  /** What kind of marker it is, as the message names it. */
  kind: string;
  /** The finding's subject, used to accept it in the config. */
  subject: string;
  source: string;
  remediation?: string;
  find(text: string): number;
}

const decode = (hex: string) => Buffer.from(hex, 'hex').toString('utf8');
const FIXED_VALUES = FIXED_MARKERS.map((entry) => decode(entry.hex));
const CAMPAIGN_VALUES = CAMPAIGN_MARKERS.map((entry) => decode(entry.hex));

/** Decoded once, when the module loads. */
const MARKERS: readonly Marker[] = [
  ...FIXED_MARKERS.map((entry, i) => {
    const value = FIXED_VALUES[i] as string;
    return {
      campaign: 'PolinRider' as const,
      kind: entry.kind,
      subject: entry.kind,
      source: sourceOf('strong.txt', entry.line),
      find: (text: string) => text.indexOf(value),
    };
  }),
  ...PATTERN_MARKERS.map((pattern) => ({
    campaign: 'PolinRider' as const,
    kind: pattern.kind,
    subject: pattern.kind,
    source: sourceOf('strong-patterns.txt', pattern.line),
    find: (text: string) => {
      const { anchor } = pattern;
      for (let at = text.indexOf(anchor); at !== -1; at = text.indexOf(anchor, at + 1)) {
        const start = pattern.matchAt(text, at);
        if (start !== -1) return start;
      }
      return -1;
    },
  })),
  ...CAMPAIGN_MARKERS.map((entry, i) => {
    const value = CAMPAIGN_VALUES[i] as string;
    return {
      campaign: 'LeaderboardCoup' as const,
      kind: entry.kind,
      subject: `LeaderboardCoup ${entry.kind}`,
      source: entry.source,
      remediation: LEADERBOARDCOUP_REMEDIATION,
      find: (text: string) => text.indexOf(value),
    };
  }),
];

/**
 * The markers checked in a skills lock file: all but the campaign's hosts, which
 * skill/untrusted-source already reports there, on the same line. The same goes for
 * devsweep.config.json, where accepting one of those findings writes the host as its subject.
 */
const LOCK_FILE_MARKERS = MARKERS.filter(
  (marker) => !(marker.campaign === 'LeaderboardCoup' && marker.kind === 'campaign host'),
);

/**
 * Every fixed marker and pattern anchor of both campaigns in one regex. A single pass over a
 * clean file rules it out, about three times faster than one indexOf per marker. Only files it
 * matches are searched marker by marker.
 */
const ANY_MARKER = new RegExp(
  [...FIXED_VALUES, ...PATTERN_MARKERS.map((pattern) => pattern.anchor), ...CAMPAIGN_VALUES]
    .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|'),
);

/**
 * One finding per file, at the first marker in it from either campaign, naming how many other
 * markers it holds. Each marker is one indexOf over the text, so a file megabytes long stays
 * quick.
 */
export function analyze(file: string, text: string): Finding[] {
  if (!ANY_MARKER.test(text)) return [];
  const name = baseName(file);
  const markers = LOCK_FILES.includes(name) || name === CONFIG_FILE ? LOCK_FILE_MARKERS : MARKERS;
  const found = markers.flatMap((marker) => {
    const at = marker.find(text);
    return at === -1 ? [] : [{ marker, at }];
  });
  const first = found.reduce<(typeof found)[number] | undefined>(
    (best, next) => (best === undefined || next.at < best.at ? next : best),
    undefined,
  );
  if (!first) return [];

  const { marker } = first;
  const { line, column } = lineAndColumn(text, first.at);
  let message =
    `Contains a known ${marker.campaign} ${marker.kind} at column ${count(column)}, a string ` +
    "from the campaign's malware that normal code doesn't contain.";
  if (found.length > 1) {
    message += ` ${plural(found.length - 1, 'other known marker')} ${found.length === 2 ? 'is' : 'are'} in this file too.`;
  }
  message += ` Source: ${marker.source}`;

  return [
    createFinding(knownMarker, {
      file,
      at: { line, column },
      subject: marker.subject,
      message,
      ...(marker.remediation !== undefined && { remediation: marker.remediation }),
    }),
  ];
}
