# Darkmatter UI: rules for every agent

The one rules file for this repo. Codex reads it directly; Claude reads it through `CLAUDE.md`.

## Agent files
- `AGENTS.md`: the rules for every agent (this file). Change rules here only.
- `CLAUDE.md`: imports this file. Only Claude-specific notes go under the import.
- `.claude/settings.json`: shared Claude Code settings. Personal ones go in `.claude/settings.local.json` (gitignored).
- `.agents/skills/<name>/SKILL.md`: this app's own skills. Codex reads them there; `.claude/skills` links to the same folder.
- Design and reference files go in `docs/`.

## Docs: what is built and why
A fresh Claude Code or Codex session learns this app from these files. Read them before changing anything:
- `README.md`: what the app does today, and how to run and test it.
- `docs/architecture.md`: the parts, how they connect, and what is built so far.
- `docs/adr/`: one short record per lasting decision: what was chosen, what else was considered, and why.

Keep them true. Every change you merge updates, in the same branch, the docs it makes wrong:
- A new or changed feature, screen, service, setting or command: `README.md` and `docs/architecture.md`.
- A lasting choice someone could undo by mistake (stack, data model, a trade-off, an option turned down): a new ADR in `docs/adr/`, with the why.
- A new rule for agents: this file.
Docs that disagree with the code are a bug: fix them when you find them.

## Where development happens
- New development starts in a cloud session that clones this repo from GitHub. Work on your own branch there and push often: the machine goes away.
- A merge on GitHub does not reach a running local copy by itself: pull `main` there and restart the app. Say so in your report.

## How to work
- In a local checkout, work in a git worktree on your own branch made from `main`, never in the main checkout:
  `git worktree add .worktrees/<topic> -b <topic> main`. Remove the worktree and its branch once the work is merged or dropped.
- When the work is done and tests pass, merge it straight into `main` and push `main` to GitHub without asking. There is no `dev` step. Never force-push.
- Pick sensible options yourself (names, defaults, either of two equal choices) and say in one line what you picked.
  Ask only when truly blocked: a sign-in, a payment, or a step that cannot be undone.
- Keep the repo root clean: no stray files or folders. Scratch work goes in a temp folder you delete when done.
- Keep the "Run dev locally" section of `README.md` current.
- Light and dark mode: every screen follows the device's setting by default (`prefers-color-scheme`), from the first
  paint, and switches live when it changes. A theme switch offers System, Light and Dark, starts on System and
  remembers a manual choice.

## Page layout
Every page has exactly one `Container` (or `dm-container` on its wrapper). `AppShell` sizes it. Put the shell in the layout and the container in the page. Never nest containers, set page widths or add side padding. Hosts wrap blocks. The independent website uses the class on sibling section wrappers. See the [guide](apps/docs/content/docs/container.mdx).

## Pixel audit
For every new or changed rendered control, block, example, layout or shared style, use the `pixel-audit` skill once per change set. In Claude Code call the Skill tool with `_chrisbull__skills__engineering__pixel-audit` if listed, or the equivalent listed name. Codex and other agents use their installed equivalent. This applies to shell edits and patches too. If the skill is missing, follow this checklist directly:

1. Add or update the real preview and its visible selectors in `apps/docs/pixel-contracts.js`, including open panels where applicable. Add a failing geometry or state check for the defect before fixing it. Cover every affected use of shared styles.
2. Inspect screenshots in both themes on phone and desktop, including zoomed reflow. Check text and icon alignment, spacing, touch targets, clipping, overflow, focus, hover, disabled and open states where applicable. Measure suspected defects in CSS pixels; fix the cause, not the tolerance.
3. Follow [the README](README.md#pixel-audit) to capture fresh evidence and run `pnpm test:pixels`. Check packed controls with `pnpm test:react` and installed blocks with `pnpm test:next` as applicable. Report what you inspected, the results and any gaps. A hook reminder or a green geometry test alone is not visual review.

## Data and secrets
- Heavy data (datasets, media, models, big caches) stays outside the repo.
- Never commit, read or print `.env` or any other secret.

## Ports and services
- The name and port live in `app.json`; read them from there, never hard-code them. This app's port is 3040.
- Keep planning, implementation and independent review in-session.
- Services the app needs (Postgres, Redis, ...) run in Docker.
