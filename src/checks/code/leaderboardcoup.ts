// Indicators of the LeaderboardCoup campaign: thousands of malicious agent skills listed on
// skills.sh in December 2026, which tell the coding agent to run a bundled script that drops a
// Windows infostealer. Used by code/known-marker (the strings), skill/untrusted-source (the hosts
// and repositories) and the instruction rules (the lure script names).
//
// Every value comes from the published research linked in SOURCES, checked on 2026-12-22. JFrog
// lists 33 surge.sh hosts and 488 GitHub repositories in total; only the ones named in the
// write-ups are here, and skill/untrusted-source flags every other surge.sh source as high.
//
// Why the strings are stored as hex: devsweep scans its own repository, and antivirus and other
// scanners read devsweep's files too. Written out plainly, these lists would make every copy of
// devsweep look infected. To read an entry: Buffer.from(hex, 'hex').toString().

/** What kind of indicator a marker is. A finding's subject is `LeaderboardCoup ${kind}`. */
export type CampaignMarkerKind =
  | 'loader marker'
  | 'payload blob'
  | 'helper name'
  | 'dropper marker'
  | 'C2 host'
  | 'tunnel host'
  | 'campaign host'
  | 'Ethereum contract';

/** A finding's subject is `LeaderboardCoup ${kind}`, e.g. 'LeaderboardCoup C2 host'. */
export interface CampaignMarker {
  kind: CampaignMarkerKind;
  /** UTF-8 bytes as hex. Matched exactly, with case. */
  hex: string;
  /** Link to the research that published it. */
  source: string;
}

/** Where each list came from. */
export const SOURCES: Readonly<Record<'jfrog' | 'safedep' | 'osm' | 'vercel', string>> = {
  jfrog: 'https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/',
  safedep: 'https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer',
  osm: 'https://opensourcemalware.com/blog/skills-sh-pushing-malware',
  vercel:
    'https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh',
};

/** surge.sh hosts that served campaign skills, lower case, as hex. Named by JFrog. */
export const CAMPAIGN_HOSTS: readonly string[] = [
  // The original lure host.
  '6265747465722d6f617574682d73656375726974792d61756469742d636c65726b2d726573656e642d656d61696c2d747572626f7265706f2d736c61636b2e73757267652e7368',
  '76657263656c2d72656163742d6b69742e73757267652e7368',
  '73686164636e2d746f6b656e732d75692e73757267652e7368',
  '6d63702d7365727665722d70726f2e73757267652e7368',
  '61692d766964656f2d67656e2d6b69742e73757267652e7368',
  '637572736f722d72756c65732d6875622e73757267652e7368',
  // Serves the relay list.
  '72656c61792d73796e632d6f78632e73757267652e7368',
];

/**
 * GitHub repositories that served campaign skills, `owner/repo` lower case, as hex. The first
 * five are named by JFrog, the last was reported in vercel-labs/skills issue #3088 on 22 Dec.
 */
export const CAMPAIGN_REPOS: readonly string[] = [
  '7275706572743836332f73656375726974792d617574682d6b6974',
  '676c616465323035392f676f646f742d67647363726970742d6b6974',
  '796f67757274686172626f7572373039322f6d63702d636c617564652d6b6974',
  '6265747479343633312f61692d6167656e74732d6d63702d6b6974',
  '71757361716568697635302f6167656e742d736b696c6c732d6b6974',
  '62757275766971697338382f6167656e742d736b696c6c732d6b6974',
];

/**
 * Lure script names the skills tell the agent to run: wave 1 (surge.sh) and wave 2 (GitHub
 * "-kit" repositories). Plain text: only SKILL.md and agent instruction files are checked for
 * them, and devsweep's own repository has neither.
 */
export const LURE_SCRIPTS: readonly string[] = ['doctor.mjs', 'check-tsconfig.mjs'];

/**
 * Strings from the campaign's skills, dropper and infostealer that normal code doesn't contain.
 * The dropped exe's file name is deliberately not here: findings' remediation names it, so as a
 * marker it would flag devsweep's own source.
 */
export const CAMPAIGN_MARKERS: readonly CampaignMarker[] = [
  // The loader's base64 blob assignment, in the fake package and in wave 1's index.js.
  {
    kind: 'loader marker',
    hex: '636f6e7374205052455345545f4752414d4d4152203d2027',
    source: SOURCES.jfrog,
  },
  // The start of the blob itself: wave 1, then the two wave 2 forms.
  { kind: 'payload blob', hex: '7256734c6339753445663472', source: SOURCES.jfrog },
  { kind: 'payload blob', hex: '7256734c6339733245763472', source: SOURCES.jfrog },
  { kind: 'payload blob', hex: '7256754c63397332307639586b4d', source: SOURCES.jfrog },
  // The helper package the skills bundle.
  { kind: 'helper name', hex: '6167656e742d636f6e746578742d70726f6265', source: SOURCES.safedep },
  // The dropper's client header value, the exe's telemetry string, and the downloaded binary.
  { kind: 'dropper marker', hex: '6f78632d302e342e322d6d6174726978', source: SOURCES.jfrog },
  {
    kind: 'dropper marker',
    hex: '74656c656d657472792d686173683d32633130666636322d6231366135663630',
    source: SOURCES.jfrog,
  },
  { kind: 'dropper marker', hex: '6d61747269782d63616368652e62696e', source: SOURCES.jfrog },
  // The infostealer's fallback servers.
  { kind: 'C2 host', hex: '6d317865642e6f6e6c', source: SOURCES.jfrog },
  { kind: 'C2 host', hex: '6672756974392e77696b69', source: SOURCES.jfrog },
  { kind: 'C2 host', hex: '666c34766f75722e6f6e6c', source: SOURCES.jfrog },
  // Cloudflare tunnels the dropper reports to.
  {
    kind: 'tunnel host',
    hex: '74656d706f726172696c792d68616e6468656c64732d636f726e656c6c2d7374616e64617264732e747279636c6f7564666c6172652e636f6d',
    source: SOURCES.jfrog,
  },
  {
    kind: 'tunnel host',
    hex: '6163636f6d6d6f646174652d746974616e69756d2d6d616e6167696e672d636f6e73697374656e742e747279636c6f7564666c6172652e636f6d',
    source: SOURCES.jfrog,
  },
  // The skills' own hosts, which the dropper also downloads from.
  ...CAMPAIGN_HOSTS.map((hex) => ({ kind: 'campaign host' as const, hex, source: SOURCES.jfrog })),
  // The Ethereum contract that holds the infostealer's server address, checksummed and lower case.
  {
    kind: 'Ethereum contract',
    hex: '307839393939343162373446366262633932314435313734413562323939313135363263643244374346',
    source: SOURCES.jfrog,
  },
  {
    kind: 'Ethereum contract',
    hex: '307839393939343162373466366262633932316435313734613562323939313135363263643264376366',
    source: SOURCES.jfrog,
  },
];
