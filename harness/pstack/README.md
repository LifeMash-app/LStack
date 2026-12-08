# pstack harness trees

This folder is generated from `pstack/skills`, `pstack/agents`, `pstack/docs/guide`, `pstack/docs/harness/`, `pstack/hooks/poteto_mode.py`, `pstack/assets/logo.png`, `pstack/README.md`, `pstack/LICENSE`, and `pstack/plugin.template.json`. Do not edit it by hand.

Cursor and Codex use `pstack/` directly, Claude Code installs `claude-code/`, and Antigravity installs `antigravity/`. Each tree leaves out the rest of `pstack/`, such as `pstack/automations`. A relative link to a pstack file that a tree leaves out points at its source on GitHub instead.

After editing those sources, run `node scripts/generate-pstack-harness-trees.mjs` from the repository root and commit the result.
