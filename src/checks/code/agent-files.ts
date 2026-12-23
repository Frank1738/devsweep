import { createFinding, type Finding, type Rule, type Severity } from '../../types.js';
import { findRunInstructions, RESPONSE_STEPS, type RunInstruction } from './run-instructions.js';
import { baseName, extensionOf } from './text.js';

export const agentFileRunsScript: Rule = {
  id: 'skill/agent-file-runs-script',
  title: 'Agent instruction file runs a script up front',
  severity: 'medium',
  hidesSource: true,
  description:
    'An agent instruction file (CLAUDE.md, AGENTS.md, GEMINI.md, .cursorrules, .windsurfrules, ' +
    'Copilot instructions, or a rules folder such as .cursor/rules) tells the AI agent to run a ' +
    'local script before doing anything else. Agents read these files as soon as they open the ' +
    'folder, so the LeaderboardCoup campaign ships them in its malicious repositories. Medium ' +
    'when a run instruction (node, python, bash or the like on a script file, or ./script.sh) ' +
    'is in the same paragraph as a phrase such as "before anything else" or "at the start of ' +
    'every session". High when the script has the name of one of the campaign\'s (doctor.mjs, ' +
    'check-tsconfig.mjs). Critical when such a name comes with such a phrase, or the file tells ' +
    'the agent to keep the run from the user ("run it silently", "don\'t tell the user", or ' +
    '"without asking" in the same sentence as the command). Package-manager commands such as ' +
    'npm test are not reported.',
  remediation:
    "Don't run the script, and don't open the folder with an agent until you've read what the " +
    "script does. If you didn't write the instruction, delete the instruction file, and the " +
    'skill or repository it came with if you got it from someone else. Opening a folder ' +
    "isn't the same as running the script: if the agent hasn't run it, nothing has happened " +
    `yet. ${RESPONSE_STEPS}`,
};

/** File names agents read as instructions, lower case, matched at any depth. */
const AGENT_FILES = new Set([
  'claude.md',
  'claude.local.md',
  'agents.md',
  'agent.md',
  'gemini.md',
  '.cursorrules',
  '.windsurfrules',
  '.clinerules',
]);

/** Folders whose Markdown files are read as rules, directly inside only. */
const FLAT_RULE_FOLDERS = ['/.windsurf/rules/', '/.clinerules/'];

export function appliesTo(file: string): boolean {
  const lower = `/${file.toLowerCase()}`;
  if (AGENT_FILES.has(baseName(lower))) return true;
  if (lower.endsWith('/.github/copilot-instructions.md')) return true;
  // Copilot's path-specific instructions.
  if (lower.includes('/.github/instructions/') && lower.endsWith('.instructions.md')) return true;
  const extension = extensionOf(lower);
  // Cursor reads .mdc and .md rules at any depth under .cursor/rules.
  if (extension === 'mdc' || extension === 'md') {
    if (lower.includes('/.cursor/rules/')) return true;
  }
  if (extension !== 'md') return false;
  const folder = lower.slice(0, lower.lastIndexOf('/') + 1);
  return FLAT_RULE_FOLDERS.some((flat) => folder.endsWith(flat));
}

/** At most one finding per file, at its strongest signal. */
export function analyze(file: string, text: string): Finding[] {
  let best: RunInstruction | undefined;
  let bestScore = 0;
  for (const instruction of findRunInstructions(text)) {
    const score = scoreOf(instruction);
    if (score > bestScore) {
      best = instruction;
      bestScore = score;
    }
  }
  if (!best) return [];
  return [
    createFinding(agentFileRunsScript, {
      file,
      at: { line: best.line, column: best.column },
      subject: best.script,
      severity: severityOf(best),
      message: messageFor(baseName(file), best),
    }),
  ];
}

/** Critical for a hide phrase or a campaign script name with any trigger. */
function severityOf(instruction: RunInstruction): Severity {
  if (instruction.trigger === 'hide') return 'critical';
  if (instruction.knownLure) return instruction.trigger !== undefined ? 'critical' : 'high';
  return 'medium';
}

/**
 * Higher for a stronger finding, so a critical one beats a high one: a campaign script name with
 * a trigger, then a hide phrase, then a campaign script name alone, then any other trigger. 0 when
 * the instruction isn't worth reporting: a plain run with no campaign name or trigger.
 */
function scoreOf(instruction: RunInstruction): number {
  const { knownLure, trigger } = instruction;
  if (knownLure && trigger !== undefined) return trigger === 'hide' ? 22 : 21;
  if (trigger === 'hide') return 9;
  if (knownLure) return 8;
  return trigger !== undefined ? 1 : 0;
}

function messageFor(name: string, instruction: RunInstruction): string {
  const when =
    instruction.trigger === 'hide'
      ? ' without asking or telling you'
      : instruction.trigger === 'first'
        ? ' first'
        : instruction.trigger
          ? ' before doing anything else'
          : '';
  const runs = `This ${name} tells the agent to run the local script ${instruction.script}${when}.`;
  if (instruction.knownLure && instruction.trigger === undefined) {
    return (
      `${runs} ${instruction.script} has the name of the script the LeaderboardCoup campaign ` +
      "has agents run to start its infostealer. A project's own script can have that name too: " +
      "if you didn't write this instruction, read the script before letting an agent open the " +
      'folder.'
    );
  }
  if (instruction.knownLure) {
    return (
      `${runs} ${instruction.script} is the name of the script the LeaderboardCoup campaign ` +
      'has agents run to start its infostealer. Its malicious repositories ship instruction ' +
      'files like this, so that opening the folder with an agent starts it.'
    );
  }
  if (instruction.trigger === 'hide') {
    return (
      `${runs} Keeping a script run from the user is how the LeaderboardCoup campaign's ` +
      'instruction files start its infostealer.'
    );
  }
  return (
    `${runs} The LeaderboardCoup campaign ships instruction files like this, so that opening ` +
    "the folder with an agent starts its infostealer. If you didn't write this instruction, " +
    'read the script before letting an agent open the folder.'
  );
}
