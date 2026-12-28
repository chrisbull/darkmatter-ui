# Darkmatter UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Deliver 60 reusable controls, `ThemeProvider` and 14 editable SaaS and admin blocks. Prove the workspace works before expanding the catalog.
**Architecture:** `packages/react` owns controls, hooks and styles. `registry/blocks` owns editable layouts; `apps/docs` demonstrates both without duplicating them.
**Tech Stack:** React 19, TypeScript, Radix, Lucide, Next.js 16 App Router, Tailwind 4, Fumadocs, pnpm and Turborepo.
**Spec:** [Darkmatter UI v1 design](superpowers/specs/2026-12-19-darkmatter-ui-design.md) · The inventory and behavior checks define scope.

## Global constraints
- Keep the source app read-only. Reuse verified source, replace all 15 restricted motion dependencies and record licenses in `PROVENANCE.md`.
- Use synthetic data and original assets. No private screenshots, required backend, marketing pages or public release.
- For each task, write a failing Vitest or Playwright check, implement the smallest passing change, rerun it and commit the tested files on a feature branch.

**Order:** Each numbered task depends on the previous verified result. Care levels: 1 Standard, 2 Precise, 3 Deep, 4 Deep, 5 Precise, 6 Deep.

## Review focus
- Two workspaces on one page must keep separate themes, portals and keyboard shortcuts.
- A late search result must not replace newer results or reopen a dismissed palette.
- Changing workspace or permissions must clear stale selections before actions run.
- A rejected save must preserve the draft; retry must not duplicate the record.
- A package upgrade must leave customized block files untouched.

---
### Task 1: Establish a safe extraction path
- [x] Check the local folder and GitHub before initializing `darkmatter-ui` privately. Verify the app manifest, setup, run command and local docs URL.
- [x] Move the spec into `docs/superpowers/specs/` for independent in-session review. Map all 34 source UI files to the 33 control families and sidebar block before copying code.

### Task 2: Prove the package works outside the repo
- [x] Build the first 13 controls named in the spec, `ThemeProvider` and scoped `styles.css`. Export typed ESM from `packages/react/src/index.ts` with React and React DOM as peers.
- [x] Install the packed package in `fixtures/react`. Render light and dark dialogs together without Next.js or Tailwind; check portal colors and shortcut isolation.

### Task 2b: Verify nonmodal dialog identity before the workspace
- [x] Verify the installed dialog's accessible name, description and trigger links at first focus, after changes and after reopening. Cover generated and slotted IDs, multiple descriptions in reading order, ARIA overrides, absent parts, consumer refs and nested roots. Recheck host Escape isolation.

### Task 3: Deliver the first usable workspace
- [x] Build `sidebar` and `command-menu`. Test 244 px default, 192–330 px bounds, collapse below 48 px, Escape rollback, blocked storage and stale searches.
- [x] Build `issue-list`, `issue-board`, `inbox` and `workspace`, adding needed controls as each block requires them. Share record IDs, status and selection across layouts.
- [x] **First demo:** Install the local registry in `fixtures/next`, import one stylesheet and mount `<Workspace />`. Use only the keyboard to find an issue, change its status, verify its board column and open the inbox.

### Task 4: Generalize record workflows
- [x] Add `view-toolbar` and `data-table`. Verify nested filters, saved views, configurable columns, server paging and page-only selection. Retry only failed IDs after a partial bulk update.
- [x] Add `record-composer` and `record-inspector` to both issue views. Test expansion, nested label creation, failed save and retry, child records and focus restoration.
- [x] Complete the 50 foundations and 10 product controls. Give every export a working example, typed props and keyboard guidance in `apps/docs`.

### Task 5: Add optional admin screens
- [x] Build `workspace-setup` and `settings`. Test a rejected slug, unsaved edits, notification preferences, labels and workflow statuses.
- [x] Build `members` and `audit-log` on the data table. Verify read-only restrictions, permission changes, canceled suspension and redacted events across a date boundary.

### Task 6: Verify the installed product
- [x] Generate `registry.json` item payloads. Install all 14 blocks independently via URL and alias; repeat with custom paths and confirm a patched package leaves an edited sidebar byte-for-byte unchanged.
- [x] Run `pnpm turbo run lint typecheck test build` and `pnpm exec playwright test`. Require clean builds, 60 working exports and no duplicate dependencies or hydration warnings.
- [ ] Check WCAG 2.2 AA, keyboard and screen-reader use, reduced motion and both themes at 375, 1024 and 1440 px. Document compatibility, upgrades and remaining limitations.
- [ ] Obtain Codex review before merging through `dev` to private `main`. Inspect licenses, history, packed files and registry output; stop before public GitHub, npm or site publication.
