# Agent guide (Cursor)

This repo is optimized for AI-assisted development via **Superpowers** (spec → plan → implementation).

## Start here

1. **CLAUDE.md** — project constraints and architecture decisions
2. **`.cursor/rules/`** — persistent Cursor rules (auto-loaded)
3. **Plan** — [`docs/superpowers/plans/2026-07-10-usage-widget-v1.md`](docs/superpowers/plans/2026-07-10-usage-widget-v1.md)
4. **Progress** — [`.superpowers/sdd/progress.md`](.superpowers/sdd/progress.md)

## Recommended Cursor workflow

| Phase | What to do |
|-------|------------|
| Orient | Read spec + plan; check progress ledger |
| Execute | Pick next unchecked task; use TDD for pure modules |
| Verify | `bun run test` + `bun run typecheck`; manual browser test when plan requires |
| Continue | Use Task subagents for large independent tasks to keep context clean |

## Skills to invoke (when relevant)

| Situation | Skill |
|-----------|-------|
| New feature / scope change | `brainstorming` → update spec → `writing-plans` |
| Execute written plan | `executing-plans` or `subagent-driven-development` |
| Parser / test-first work | `test-driven-development` |
| Bug investigation | `systematic-debugging` |
| Branch wrap-up | `finishing-a-development-branch` |

## Quick commands

```bash
bun install && bun run test && bun run typecheck && bun run build
```

## Current state (update as tasks complete)

- Branch: `feat/usage-widget-v1`
- Tasks 1–5: done (full extension buildable in `dist/`)
- Pending: manual Chrome + Firefox load-unpacked verification
