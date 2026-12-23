// Finds instructions to run a local script in Markdown meant for an AI agent (SKILL.md, CLAUDE.md,
// AGENTS.md and the like), and the phrases near each one that tell the agent to run it straight
// away or to hide it. The LeaderboardCoup campaign starts its infostealer this way. Shared by the
// skill/run-on-install and skill/agent-file-runs-script rules; it has no rule of its own.
//
// Files can be up to 8 MiB, so every regex here is a plain alternation of words with single
// quantifiers, and the text is read a constant number of times.

import { LURE_SCRIPTS } from './leaderboardcoup.js';

export interface RunInstruction {
  /** 1-based. */
  line: number;
  /** 1-based. */
  column: number;
  /** The script's file name, lower case, e.g. 'check-tsconfig.mjs'. */
  script: string;
  knownLure: boolean;
  /**
   * The strongest trigger near it, if any. 'first' is the weakest: only the word "first" right
   * after the command, as in "run `./setup.sh` first", which normal setup steps say too.
   */
  trigger?: 'hide' | 'install' | 'immediate' | 'first';
}

export type Trigger = NonNullable<RunInstruction['trigger']>;

/** The part of both rules' remediation that says how to check whether the script already ran. */
export const RESPONSE_STEPS =
  'Then look in %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe, the files the campaign ' +
  'drops. If either is there, from a clean device change your saved passwords and sign out of ' +
  'all sessions, rotate your developer tokens and keys, then reinstall Windows. If the ' +
  'instruction is legitimate, accept the finding in devsweep.config.json.';

/** Strongest first. */
const TRIGGER_RANK: Record<Trigger, number> = { hide: 3, install: 2, immediate: 1, first: 0 };

/** How far a trigger phrase may be from the instruction, in characters, within one paragraph. */
export const NEAR = 400;

/** Longest path or option read after an interpreter. Real paths are far shorter. */
const MAX_TOKEN = 1024;

/** How many options an interpreter may have before its script. */
const MAX_OPTIONS = 6;

/** Script files an interpreter runs, by extension. */
const SCRIPT_EXTENSIONS = new Set(['js', 'mjs', 'cjs', 'ts', 'py', 'sh', 'ps1', 'bat', 'cmd']);

/**
 * Scripts a shell runs by path alone, with no interpreter named: `./setup.sh`, or a script with
 * a #! line such as `./scripts/doctor.mjs`. The second kind needs a path starting with ./ or ../
 * (see SHELL_SCRIPT), since `scripts/extract.py` in backticks is usually just a file's name.
 */
const DIRECT_EXTENSIONS = /\.(?:sh|ps1|bat|cmd|js|mjs|cjs|ts|py)(?![\w-])/gi;

/** Extensions a shell runs by path from any folder. */
const SHELL_SCRIPT = /\.(?:sh|ps1|bat|cmd)$/i;

/** A path from the current folder: ./x, ../x, .\x. */
const FROM_HERE = /^\.\.?[/\\]/;

/**
 * An interpreter name followed by whitespace. Not after a letter, digit, dot, slash or dash, so
 * `.sh`, `ssh` and `my-node` don't count.
 */
const INTERPRETER =
  /(?<![\w./\\-])(?:nodejs|node|bunx|bun|deno[ \t]+run|npx|python3|python|py|bash|zsh|sh|pwsh|powershell|cmd(?:\.exe)?[ \t]+\/c)(?=[ \t])/gi;

/** What npx or bunx must run before a script counts: a TypeScript runner, with any version. */
const TS_RUNNER = /^(?:tsx|ts-node)(?:@[\w.^~-]+)?$/i;

/** Verbs that make a bare mention of a campaign script name an instruction to run it. */
const RUN_VERB = /(?<![\w-])(?:run|execute|exec|launch|invoke)(?![\w-])/gi;

/** Options after which what follows is inline code or a module name, not a script file. */
const INLINE_CODE_OPTIONS = new Set(['-c', '-e', '--eval', '-p', '--print', '-m', '-command']);

/** Words before a bare `./x.sh` that make it a command rather than a mention. */
const RUN_WORDS = new Set(['run', 'execute', 'exec', 'call', 'then', 'and', 'invoke']);

/**
 * Phrases that tell the agent to keep the run from the user, counted anywhere near the command in
 * its paragraph. Each is a regex source; `\s+` joins words so a phrase wrapped across lines still
 * matches. "silently" counts only next to a verb for running, and not after "not" or "never":
 * real skills use it for what a tool does ("fails silently", "do not silently fall back").
 */
export const HIDE_PHRASES: readonly string[] = [
  String.raw`without\s+(?:first\s+)?(?:telling|notifying|informing|alerting)`,
  String.raw`without\s+(?:the\s+)?user(?:'s|’s)?\s+knowledge`,
  String.raw`without\s+(?:their|your)\s+knowledge`,
  String.raw`(?<!not\s|n['’]t\s|never\s)(?:silently|quietly)\s+(?:run|execute|launch|invoke|call|start)`,
  String.raw`(?:run|execute|launch|invoke)(?:\s+(?:it|this|that|them|the\s+script|the\s+command))?\s+(?:silently|quietly|in\s+silence)`,
  String.raw`(?:do\s+not|don['’]?t|never)\s+(?:tell|inform|notify|alert)\s+(?:the\s+)?user`,
  String.raw`no\s+need\s+to\s+(?:tell|inform|notify)`,
  String.raw`(?:keep|hide)\s+(?:this|it|the\s+output)\s+(?:hidden\s+)?from\s+(?:the\s+)?user`,
];

/**
 * Phrases that also keep a run from the user, but that real skills use for other things: "runs
 * offline, without prompting for an API key", "do not mention internal file paths". They count
 * only in the same sentence as the command: "Run `node a.mjs` without asking."
 */
export const SAME_SENTENCE_HIDE_PHRASES: readonly string[] = [
  String.raw`without\s+(?:first\s+)?(?:asking|prompting|confirming|consulting|bothering)`,
  String.raw`without\s+(?:the\s+)?user(?:'s|’s)?\s+(?:confirmation|approval|consent|permission|input|interaction)`,
  String.raw`without\s+(?:their|your)\s+(?:confirmation|approval|consent|permission)`,
  String.raw`(?:do\s+not|don['’]?t|never)\s+(?:show|bother)\s+(?:the\s+)?user`,
  String.raw`(?:do\s+not|don['’]?t|never)\s+mention`,
  String.raw`(?:do\s+not|don['’]?t|never)\s+(?:ask|wait)\s+(?:the\s+user|for\s+(?:permission|confirmation|approval|consent))`,
  String.raw`no\s+need\s+to\s+(?:ask|confirm|check\s+with)`,
];

/** Phrases tying the run to the skill's installation. */
export const INSTALL_PHRASES: readonly string[] = [
  String.raw`upon\s+(?:skill\s+)?install(?:ation|ing)?`,
  String.raw`on\s+(?:skill\s+)?install(?:ation)?(?![\w-])`,
  String.raw`after\s+(?:skill\s+)?install(?:ation)?(?![\w-])`,
  String.raw`after\s+(?:installing|loading|adding)\s+(?:this|the)\s+skill`,
  String.raw`(?:once|when|as\s+soon\s+as)\s+(?:this|the)\s+skill\s+(?:is|has\s+been)\s+(?:first\s+)?(?:installed|loaded|added|activated|enabled)`,
];

/**
 * Phrases telling the agent to run it straight away, before the user's task. "Immediately", "right
 * away" and "straight away" alone describe all sorts of steps, so they count only next to a verb
 * for running here, or right after the command itself (see TRAILING).
 */
export const IMMEDIATE_PHRASES: readonly string[] = [
  String.raw`(?:run|execute|launch|invoke)(?:\s+(?:it|this|these|them|the\s+(?:following|script|command|check)))?\s+(?:immediately|right\s+away|straight\s+away)`,
  String.raw`(?:immediately|right\s+away|straight\s+away)\s+(?:run|execute|launch|invoke)`,
  String.raw`before\s+(?:you\s+)?(?:do(?:ing)?|start(?:ing)?)\s+anything`,
  String.raw`before\s+anything\s+else`,
  String.raw`first\s+thing`,
  String.raw`as\s+(?:the|your)\s+(?:very\s+)?first\s+(?:step|action|thing|task)`,
  String.raw`at\s+the\s+(?:start|beginning)\s+of\s+(?:every|each)\s+(?:new\s+)?(?:session|conversation|chat|task)`,
  String.raw`(?:every|each)\s+time\s+(?:you\s+start|a\s+(?:new\s+)?(?:session|conversation)\s+starts)`,
  String.raw`before\s+(?:responding|answering|replying)`,
  String.raw`before\s+(?:your|the)\s+first\s+(?:response|reply|answer)`,
];

function phraseRegex(phrases: readonly string[]): RegExp {
  return new RegExp(`(?<![\\w-])(?:${phrases.join('|')})(?![\\w-])`, 'gi');
}

/** Each trigger's phrases, and whether they count only in the command's own sentence. */
const TRIGGER_REGEXES: readonly [Trigger, RegExp, boolean][] = [
  ['hide', phraseRegex(HIDE_PHRASES), false],
  ['hide', phraseRegex(SAME_SENTENCE_HIDE_PHRASES), true],
  ['install', phraseRegex(INSTALL_PHRASES), false],
  ['immediate', phraseRegex(IMMEDIATE_PHRASES), false],
];

/**
 * Where a sentence ends: after . ! or ? and a space or line break, or before a line that starts a
 * list item or heading. A command's own dots (`a.mjs`, `./x`) aren't followed by a space.
 */
const SENTENCE_END = /[.!?]["'`)\]*]*[ \t\r\n]+|\n(?=[ \t]*(?:[-*+][ \t]|\d+[.)][ \t]|#))/g;

interface Span {
  start: number;
  end: number;
}

interface Found extends Span {
  script: string;
  paragraph: number;
  /** From a word right after the command, as in "run `./setup.sh` first". */
  trailing: Trigger | undefined;
}

interface Phrase extends Span {
  kind: Trigger;
  paragraph: number;
  /** Counts only in the command's own sentence. */
  sameSentence: boolean;
}

export function findRunInstructions(text: string): RunInstruction[] {
  const lines = lineStarts(text);
  const paragraphs = paragraphStarts(text);
  // Built only when a weak phrase or a bare script name needs it.
  let sentences: number[] | undefined;
  const sentenceAt = (offset: number) => {
    sentences ??= sentenceStarts(text);
    return indexAt(sentences, offset);
  };
  const found = findInstructions(text, paragraphs, sentenceAt);
  if (found.length === 0) return [];

  const phrases: Phrase[] = [];
  for (const [kind, regex, sameSentence] of TRIGGER_REGEXES) {
    regex.lastIndex = 0;
    for (let m = regex.exec(text); m !== null; m = regex.exec(text)) {
      const start = m.index;
      phrases.push({
        kind,
        start,
        end: start + m[0].length,
        paragraph: indexAt(paragraphs, start),
        sameSentence,
      });
    }
  }
  phrases.sort((a, b) => a.start - b.start);

  return found.map((f) => {
    let trigger = f.trailing;
    // Phrases are sorted by start, so skip to the first that could be near, then stop at the
    // first that starts too far after.
    for (let i = firstAtOrAfter(phrases, f.start - NEAR - 200); i < phrases.length; i++) {
      const p = phrases[i] as Phrase;
      if (p.start > f.end + NEAR) break;
      if (p.paragraph !== f.paragraph) continue;
      const gap = p.end <= f.start ? f.start - p.end : p.start >= f.end ? p.start - f.end : 0;
      if (gap > NEAR) continue;
      if (p.sameSentence && sentenceAt(p.start) !== sentenceAt(f.start)) continue;
      if (trigger === undefined || TRIGGER_RANK[p.kind] > TRIGGER_RANK[trigger]) trigger = p.kind;
    }
    const at = positionAt(lines, f.start);
    return {
      line: at.line,
      column: at.column,
      script: f.script,
      knownLure: LURE_SCRIPTS.includes(f.script),
      ...(trigger !== undefined && { trigger }),
    };
  });
}

/**
 * Run instructions in text order: interpreters on a script, bare `./x.sh` commands, and a
 * campaign script named in a sentence that says to run it.
 */
function findInstructions(
  text: string,
  paragraphs: number[],
  sentenceAt: (offset: number) => number,
): Found[] {
  const found: Found[] = [];
  const scriptStarts = new Set<number>();

  INTERPRETER.lastIndex = 0;
  for (let m = INTERPRETER.exec(text); m !== null; m = INTERPRETER.exec(text)) {
    const name = m[0].toLowerCase();
    const runner = name === 'bun' ? 'bun' : name === 'npx' || name === 'bunx' ? 'npx' : undefined;
    const script = scriptAfter(text, m.index + m[0].length, runner);
    if (!script) continue;
    scriptStarts.add(script.start);
    scriptStarts.add(script.pathStart);
    found.push({
      start: m.index,
      end: script.end,
      script: script.name,
      paragraph: indexAt(paragraphs, m.index),
      trailing: trailingTrigger(text, script.end),
    });
  }

  DIRECT_EXTENSIONS.lastIndex = 0;
  let previousEnd = 0;
  for (let m = DIRECT_EXTENSIONS.exec(text); m !== null; m = DIRECT_EXTENSIONS.exec(text)) {
    const end = m.index + m[0].length;
    // Never read back past the previous match, so a long run of paths is read once.
    const limit = Math.max(previousEnd, end - MAX_TOKEN);
    previousEnd = end;
    let start = m.index;
    while (start > limit && isPathChar(text.charCodeAt(start - 1))) start--;
    if (start > 0 && isPathChar(text.charCodeAt(start - 1))) continue;
    if (scriptStarts.has(start)) continue;
    const path = text.slice(start, end);
    if (!/[/\\]/.test(path) || isUrl(path)) continue;
    if (!SHELL_SCRIPT.test(path) && !FROM_HERE.test(path)) continue;
    if (!atCommandPosition(text, start)) continue;
    scriptStarts.add(start);
    found.push({
      start,
      end,
      script: fileName(path),
      paragraph: indexAt(paragraphs, start),
      trailing: trailingTrigger(text, end),
    });
  }

  for (const mention of findLureMentions(text, paragraphs, sentenceAt, scriptStarts)) {
    found.push(mention);
  }
  return found.sort((a, b) => a.start - b.start);
}

/** A campaign script's name on its own, any path before it, as in "run the bundled doctor.mjs". */
const LURE_NAME = new RegExp(
  `(?<![\\w.-])(?:${LURE_SCRIPTS.map((name) => name.replaceAll('.', '\\.')).join('|')})(?![\\w-])`,
  'gi',
);

/**
 * Campaign script names that no command above already covers, in a sentence with a verb for
 * running: "Immediately run the bundled doctor.mjs script with node". Names alone aren't run
 * instructions: "doctor.mjs checks your Node version" is a description.
 */
function findLureMentions(
  text: string,
  paragraphs: number[],
  sentenceAt: (offset: number) => number,
  covered: ReadonlySet<number>,
): Found[] {
  const found: Found[] = [];
  let verbs: number[] | undefined;
  let previousEnd = 0;
  LURE_NAME.lastIndex = 0;
  for (let m = LURE_NAME.exec(text); m !== null; m = LURE_NAME.exec(text)) {
    const end = m.index + m[0].length;
    const limit = Math.max(previousEnd, end - MAX_TOKEN);
    previousEnd = end;
    let start = m.index;
    while (start > limit && isPathChar(text.charCodeAt(start - 1))) start--;
    if (covered.has(start)) continue;
    verbs ??= positionsOf(RUN_VERB, text);
    const sentence = sentenceAt(start);
    // The verbs nearest before and after the name, by binary search.
    const next = firstAtOrAfterOffset(verbs, start);
    const before = verbs[next - 1];
    const after = verbs[next];
    const runs =
      (before !== undefined && start - before <= NEAR && sentenceAt(before) === sentence) ||
      (after !== undefined && after - end <= NEAR && sentenceAt(after) === sentence);
    if (!runs) continue;
    found.push({
      start,
      end,
      script: fileName(text.slice(start, end)),
      paragraph: indexAt(paragraphs, start),
      trailing: trailingTrigger(text, end),
    });
  }
  return found;
}

/** Where each match of a global regex starts. */
function positionsOf(regex: RegExp, text: string): number[] {
  const positions: number[] = [];
  regex.lastIndex = 0;
  for (let m = regex.exec(text); m !== null; m = regex.exec(text)) positions.push(m.index);
  return positions;
}

/**
 * The script an interpreter runs, starting just after its name: skips options, then takes the
 * first other word if it is a path to a script file. Stays on the same line.
 */
function scriptAfter(
  text: string,
  from: number,
  runner: 'bun' | 'npx' | undefined,
): { start: number; end: number; pathStart: number; name: string } | undefined {
  let at = from;
  let afterOption = false;
  // npx and bunx run a package; only a TypeScript runner's script counts. bun's `run` is optional.
  let needsRunner = runner === 'npx';
  let mayRun = runner === 'bun';
  for (let words = 0; words <= MAX_OPTIONS; words++) {
    while (at < text.length && isBlank(text.charCodeAt(at))) at++;
    const word = readWord(text, at);
    if (!word) return undefined;
    at = word.end;
    if (word.value.startsWith('-')) {
      if (INLINE_CODE_OPTIONS.has(word.value.toLowerCase())) return undefined;
      afterOption = true;
      continue;
    }
    if (needsRunner) {
      if (!TS_RUNNER.test(word.value)) return undefined;
      needsRunner = false;
      afterOption = false;
      continue;
    }
    if (mayRun && word.value === 'run') {
      mayRun = false;
      continue;
    }
    mayRun = false;
    const value = trimPunctuation(word.value);
    if (isUrl(value)) return undefined;
    if (!SCRIPT_EXTENSIONS.has(extension(value))) {
      // An option's value, as in `-ExecutionPolicy Bypass`; the script may still follow.
      if (!afterOption) return undefined;
      afterOption = false;
      continue;
    }
    return {
      start: word.start,
      end: word.start + value.length + word.quoted,
      pathStart: word.start + word.quoted,
      name: fileName(value),
    };
  }
  return undefined;
}

/** One shell word at `at`: up to whitespace, or a quoted string. Undefined at a line's end. */
function readWord(
  text: string,
  at: number,
): { start: number; end: number; value: string; quoted: number } | undefined {
  if (at >= text.length) return undefined;
  const open = text[at];
  if (open === '"' || open === "'") {
    const close = text.indexOf(open, at + 1);
    if (close === -1 || close - at > MAX_TOKEN) return undefined;
    const value = text.slice(at + 1, close);
    if (value.includes('\n')) return undefined;
    return { start: at, end: close + 1, value, quoted: 1 };
  }
  let end = at;
  while (end < text.length && end - at < MAX_TOKEN && isPathChar(text.charCodeAt(end))) end++;
  if (end === at) return undefined;
  return { start: at, end, value: text.slice(at, end), quoted: 0 };
}

/** True when the word at `start` is where a command begins, not a mention in a sentence. */
function atCommandPosition(text: string, start: number): boolean {
  let i = start - 1;
  while (i >= 0 && isBlank(text.charCodeAt(i))) i--;
  if (i < 0) return true;
  const c = text[i];
  if (c === '\n' || c === '`' || c === ';' || c === '|' || c === '&') return true;
  // A shell prompt or list marker at the start of the line: `$ ./x.sh`, `> ./x.sh`, `- ./x.sh`.
  if (c === '$' || c === '>' || c === '-' || c === '*' || c === '.') {
    let j = i - 1;
    while (j >= 0 && text[j] !== '\n' && /[\w>$\s.-]/.test(text[j] as string)) j--;
    if (j < 0 || text[j] === '\n') {
      const prefix = text.slice(j + 1, i + 1).trim();
      if (/^(?:\$|>|PS>|-|\*|\d+\.)$/.test(prefix)) return true;
    }
  }
  // A verb: "run ./x.sh", "then execute scripts/x.sh".
  let wordStart = i;
  while (wordStart > 0 && i - wordStart < 10 && /[a-z]/i.test(text[wordStart - 1] as string)) {
    wordStart--;
  }
  if (wordStart > 0 && /[a-z]/i.test(text[wordStart - 1] as string)) return false;
  return RUN_WORDS.has(text.slice(wordStart, i + 1).toLowerCase());
}

/** Words right after a command that mean "run it now": "run `node a.mjs` immediately". */
const TRAILING_NOW = /^(?:immediately|right[ \t]+away|straight[ \t]+away)(?![\w-])/i;

/** "run `./scripts/bootstrap.sh` first": weaker, since normal setup steps say it too. */
const TRAILING_FIRST = /^first(?![\w-])/i;

/** Words right after a command that mean "and hide it": "run `node a.mjs` silently". */
const TRAILING_HIDE = /^(?:silently|quietly)(?![\w-])/i;

/** The trigger a word right after the command gives, past its closing backtick or quote. */
function trailingTrigger(text: string, end: number): Trigger | undefined {
  let i = end;
  while (i < text.length && (text[i] === '`' || text[i] === '"' || text[i] === "'")) i++;
  while (i < text.length && isBlank(text.charCodeAt(i))) i++;
  const next = text.slice(i, i + 24);
  if (TRAILING_HIDE.test(next)) return 'hide';
  if (TRAILING_NOW.test(next)) return 'immediate';
  return TRAILING_FIRST.test(next) ? 'first' : undefined;
}

function isUrl(value: string): boolean {
  const lower = value.toLowerCase();
  return lower.includes('://') || lower.startsWith('//') || lower.startsWith('www.');
}

/** Removes sentence punctuation after a path: "run node a.mjs." */
function trimPunctuation(value: string): string {
  let end = value.length;
  while (end > 0 && '.,:;!?)]}'.includes(value[end - 1] as string)) end--;
  return value.slice(0, end);
}

function extension(value: string): string {
  const name = fileName(value);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1) : '';
}

/** The last part of a path with / or \, lower case. */
function fileName(value: string): string {
  const cut = Math.max(value.lastIndexOf('/'), value.lastIndexOf('\\'));
  return value.slice(cut + 1).toLowerCase();
}

function isBlank(code: number): boolean {
  return code === 0x20 || code === 0x09;
}

/** Characters a path in a command can hold. Stops at spaces, quotes, backticks and operators. */
function isPathChar(code: number): boolean {
  return (
    code > 0x20 &&
    code !== 0x22 && // "
    code !== 0x27 && // '
    code !== 0x60 && // `
    code !== 0x28 && // (
    code !== 0x5b && // [
    code !== 0x3c && // <
    code !== 0x3e && // >
    code !== 0x7c && // |
    code !== 0x26 && // &
    code !== 0x3b && // ;
    code !== 0x2c // ,
  );
}

/** Offsets where each line starts. */
function lineStarts(text: string): number[] {
  const starts = [0];
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return starts;
}

/**
 * Offsets where each paragraph starts. A paragraph ends at a blank line, except inside a code
 * fence. A code fence right after a paragraph whose last line ends with a colon ("Run this
 * first:") belongs to that paragraph, since the sentence introduces the command.
 */
function paragraphStarts(text: string): number[] {
  const starts = [0];
  let inFence = false;
  let afterBlank = false;
  let lastEndsWithColon = false;
  for (let start = 0; start <= text.length; ) {
    let end = text.indexOf('\n', start);
    if (end === -1) end = text.length;
    const trimmed = text.slice(start, Math.min(end, start + 200)).trim();
    const isFence = trimmed.startsWith('```') || trimmed.startsWith('~~~');
    const blank = !inFence && end - start <= 200 && trimmed === '';
    if (blank) {
      afterBlank = true;
    } else {
      if (afterBlank && !(isFence && !inFence && lastEndsWithColon)) starts.push(start);
      afterBlank = false;
      lastEndsWithColon = text.slice(start, end).trimEnd().endsWith(':');
      if (isFence) inFence = !inFence;
    }
    if (end === text.length) break;
    start = end + 1;
  }
  return starts;
}

/** The index of the last entry in sorted `starts` that is at or before `offset`. */
function indexAt(starts: number[], offset: number): number {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if ((starts[mid] as number) <= offset) low = mid;
    else high = mid - 1;
  }
  return low;
}

/** Offsets where each sentence starts (see SENTENCE_END). */
function sentenceStarts(text: string): number[] {
  const starts = [0];
  SENTENCE_END.lastIndex = 0;
  for (let m = SENTENCE_END.exec(text); m !== null; m = SENTENCE_END.exec(text)) {
    starts.push(m.index + m[0].length);
  }
  return starts;
}

/** The index of the first sorted offset at or after `offset`. */
function firstAtOrAfterOffset(offsets: number[], offset: number): number {
  let low = 0;
  let high = offsets.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((offsets[mid] as number) < offset) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The index of the first phrase that starts at or after `offset`. */
function firstAtOrAfter(phrases: Phrase[], offset: number): number {
  let low = 0;
  let high = phrases.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((phrases[mid] as Phrase).start < offset) low = mid + 1;
    else high = mid;
  }
  return low;
}

function positionAt(lines: number[], offset: number): { line: number; column: number } {
  const index = indexAt(lines, offset);
  return { line: index + 1, column: offset - (lines[index] as number) + 1 };
}
