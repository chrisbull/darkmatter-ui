import { readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';

const event = JSON.parse(readFileSync(0, 'utf8'));
const file = event.tool_input?.file_path ?? event.tool_response?.filePath;
if (!['Write', 'Edit'].includes(event.tool_name) || typeof file !== 'string') process.exit(0);

const project = process.env.CLAUDE_PROJECT_DIR ?? resolve(import.meta.dirname, '..');
// A session opened at the repo root can also edit a linked checkout below it.
const path = relative(project, resolve(event.cwd ?? project, file)).split(sep).join('/')
  .replace(/^(?:(?:\.worktrees|\.claude\/worktrees)\/[^/]+\/)+/, '');
if (!/^(packages\/react\/src|registry\/blocks|apps\/docs\/(app|examples)|fixtures\/(react|next))\//.test(path) ||
    !/\.(tsx|jsx|css|scss|sass|less)$/.test(path) ||
    /\/(node_modules|__tests__|\.consumer-[^/]+)\/|\.(test|spec)\./.test(path)) process.exit(0);

// Never interpolate paths, edits or tool output into the agent's instructions.
console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'PostToolUse',
    additionalContext: 'New or changed rendered UI requires a pixel audit. Use the Skill tool once per change set with _chrisbull__skills__engineering__pixel-audit if listed, or the listed pixel-audit equivalent. If unavailable, follow the Pixel audit checklist in AGENTS.md directly. Extend the contracts, inspect screenshots and run pnpm test:pixels before handoff, not after each edit.',
  },
}));
