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
    '.clinerules, .github/copilot-instructions.md or a .cursor/rules/*.mdc file) tells the AI ' +
    'agent to run a local script before doing anything else. The agent reads these files as ' +
    'soon as it opens the folder, so the LeaderboardCoup campaign ships them in its malicious ' +
    'repositories: opening the cloned repository with an agent is enough to start its ' +
    'infostealer. Medium when a run instruction (an interpreter such as node, python or bash on ' +
    'a script file, or a bare ./script.sh) is in the same paragraph as a phrase such as ' +
    '"before anything else", "immediately" or "at the start of every session". Critical when ' +
    "the script is one of the campaign's (doctor.mjs, check-tsconfig.mjs) or the file tells the " +
    'agent to keep the run from the user ("without asking", "silently", "don\'t tell the ' +
    'user"). Package-manager commands such as npm test are not reported.',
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
  'agents.md',
  'gemini.md',
  '.cursorrules',
  '.windsurfrules',
  '.clinerules',
]);

export function appliesTo(file: string): boolean {
  const lower = `/${file.toLowerCase()}`;
  if (AGENT_FILES.has(baseName(lower))) return true;
  if (lower.endsWith('/.github/copilot-instructions.md')) return true;
  // Cline also reads .clinerules as a folder of Markdown files.
  const folder = baseName(lower.slice(0, lower.lastIndexOf('/')));
  if (folder === '.clinerules' && extensionOf(lower) === 'md') return true;
  return extensionOf(lower) === 'mdc' && lower.includes('/.cursor/rules/');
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

function severityOf(instruction: RunInstruction): Severity {
  return instruction.knownLure || instruction.trigger === 'hide' ? 'critical' : 'medium';
}

/** 0 when the instruction isn't worth reporting: a plain run with no lure or trigger. */
function scoreOf(instruction: RunInstruction): number {
  const trigger = instruction.trigger === 'hide' ? 2 : instruction.trigger ? 1 : 0;
  return instruction.knownLure ? 10 + trigger : trigger;
}

function messageFor(name: string, instruction: RunInstruction): string {
  const when =
    instruction.trigger === 'hide'
      ? ' without asking or telling you'
      : instruction.trigger
        ? ' before doing anything else'
        : '';
  const runs = `This ${name} tells the agent to run the local script ${instruction.script}${when}.`;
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
