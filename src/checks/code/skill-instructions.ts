import { createFinding, type Finding, type Rule, type Severity } from '../../types.js';
import {
  findRunInstructions,
  RESPONSE_STEPS,
  type RunInstruction,
  type Trigger,
} from './run-instructions.js';
import { baseName } from './text.js';

export const runOnInstall: Rule = {
  id: 'skill/run-on-install',
  title: 'Skill runs a script on install',
  severity: 'high',
  hidesSource: true,
  description:
    'A SKILL.md tells the AI agent to run a script that came with the skill as soon as the ' +
    'skill is installed, or before doing anything else, without the user asking for it. The ' +
    'LeaderboardCoup campaign starts its Windows infostealer this way. High when a run ' +
    'instruction (an interpreter such as node, python or bash on a script file, or a bare ' +
    './script.sh) is in the same paragraph as a phrase such as "immediately", "upon ' +
    'installation" or "before doing anything else", and when the script has the name of one of ' +
    "the campaign's (doctor.mjs, check-tsconfig.mjs). Critical when the front matter has an " +
    'Action-Required line, when a campaign script name comes with such a phrase, or when the ' +
    'skill tells the agent to keep the run from the user ("run it silently", "don\'t tell the ' +
    'user", or "without asking" in the same sentence as the command). A plain "run this script ' +
    'to parse the file", or "run setup.sh first", is how normal skills work and is not reported.',
  remediation:
    "Installing a skill isn't the same as running it, so if the agent hasn't run the script, " +
    "nothing has happened yet. Don't run the script, and don't let an agent run it. Delete the " +
    'skill folder and any agent instruction files that came with it (CLAUDE.md, AGENTS.md, ' +
    `.cursorrules and the like). ${RESPONSE_STEPS}`,
};

/** The front-matter key the campaign's first skills used: Action-Required, any case or joiner. */
const ACTION_REQUIRED = /^[ \t]*["']?action[-_ ]required["']?[ \t]*:/i;

/** Front matter longer than this is unusual; stop looking for its end. */
const MAX_FRONT_MATTER_LINES = 200;

export function appliesTo(file: string): boolean {
  return baseName(file).toLowerCase() === 'skill.md';
}

/** At most one finding per file, at its strongest signal. */
export function analyze(file: string, text: string): Finding[] {
  const actionRequired = findActionRequired(text);
  const instructions = findRunInstructions(text);
  const best = strongest(instructions);

  if (actionRequired) {
    const runs = instructions.find((i) => i.knownLure) ?? best ?? instructions[0];
    return [
      createFinding(runOnInstall, {
        file,
        at: actionRequired,
        subject: 'Action-Required',
        severity: 'critical',
        message:
          "This SKILL.md's front matter has an Action-Required line, which tells the agent to " +
          'act as soon as the skill is installed, without asking you' +
          (runs ? `, and the skill tells it to run the bundled script ${runs.script}` : '') +
          ". That's how the LeaderboardCoup campaign's skills start their infostealer.",
      }),
    ];
  }

  if (!best) return [];
  return [
    createFinding(runOnInstall, {
      file,
      at: { line: best.line, column: best.column },
      subject: best.script,
      severity: severityOf(best),
      message: messageFor(best),
    }),
  ];
}

/** Critical for a hide phrase or a campaign script name with any trigger, else high. */
function severityOf(instruction: RunInstruction): Severity {
  if (instruction.trigger === 'hide') return 'critical';
  return instruction.knownLure && instruction.trigger !== undefined ? 'critical' : 'high';
}

/** The instruction worth reporting, by scoreOf. Undefined if none is. */
function strongest(instructions: RunInstruction[]): RunInstruction | undefined {
  let best: RunInstruction | undefined;
  let bestScore = 0;
  for (const instruction of instructions) {
    const score = scoreOf(instruction);
    if (score > bestScore) {
      best = instruction;
      bestScore = score;
    }
  }
  return best;
}

/** A trailing "first" alone isn't reported: normal skills have setup steps like that. */
const TRIGGER_SCORE: Record<Trigger, number> = { hide: 3, install: 2, immediate: 1, first: 0 };

/**
 * Higher for a stronger finding, so a critical one beats a high one: a campaign script name with
 * a trigger, then a hide phrase, then a campaign script name alone, then by trigger.
 */
function scoreOf(instruction: RunInstruction): number {
  const { knownLure, trigger } = instruction;
  if (knownLure && trigger !== undefined) return 20 + TRIGGER_SCORE[trigger];
  if (trigger === 'hide') return 9;
  if (knownLure) return 8;
  return trigger !== undefined ? TRIGGER_SCORE[trigger] : 0;
}

const WHEN: Record<Trigger, string> = {
  hide: ' without asking or telling you',
  install: ' as soon as the skill is installed',
  immediate: ' straight away, before doing anything else',
  first: ' first',
};

function messageFor(instruction: RunInstruction): string {
  const when = instruction.trigger ? WHEN[instruction.trigger] : '';
  const runs = `This SKILL.md tells the agent to run the bundled script ${instruction.script}${when}.`;
  if (instruction.knownLure && instruction.trigger !== undefined) {
    return (
      `${runs} ${instruction.script} is the name of the script the LeaderboardCoup campaign's ` +
      'skills have the agent run to start their infostealer.'
    );
  }
  if (instruction.knownLure) {
    return (
      `${runs} ${instruction.script} has the name of the script the LeaderboardCoup ` +
      "campaign's skills have the agent run to start their infostealer. A project's own " +
      "script can have that name too: if you didn't write this skill, read the script before " +
      'letting an agent run it.'
    );
  }
  if (instruction.trigger === 'hide') {
    return (
      `${runs} Keeping a script run from the user is how the LeaderboardCoup campaign's skills ` +
      'start their infostealer.'
    );
  }
  return (
    `${runs} That's how the LeaderboardCoup campaign's skills start their infostealer; a normal ` +
    'skill runs its scripts only when a task needs them.'
  );
}

/**
 * The position of an Action-Required key in the front matter: the block between a `---` first
 * line and the next `---` or `...` line. Undefined when there's no front matter or no such key.
 */
function findActionRequired(text: string): { line: number; column: number } | undefined {
  let start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  for (let number = 1; number <= MAX_FRONT_MATTER_LINES; number++) {
    let end = text.indexOf('\n', start);
    if (end === -1) end = text.length;
    const line = text.slice(start, end).replace(/\r$/, '');
    if (number === 1) {
      if (line.trimEnd() !== '---') return undefined;
    } else if (line.trimEnd() === '---' || line.trimEnd() === '...') {
      return undefined;
    } else if (ACTION_REQUIRED.test(line)) {
      return { line: number, column: line.length - line.trimStart().length + 1 };
    }
    if (end === text.length) return undefined;
    start = end + 1;
  }
  return undefined;
}
