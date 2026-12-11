# LStack in Antigravity

Read once per session before following a bundled pstack skill. These mappings replace Cursor-specific tool, subagent, model, and path instructions in the skills and their references. Keep the playbook steps. `<pstack>` is this plugin's root, two directories above this file. If a Cursor field has no row, drop it and note the omission. Never pass a field or value that the active tool schema rejects.

## Tools

| Cursor | Antigravity |
| --- | --- |
| `Read`, `Grep`, `Glob`, `Bash`, file edits | `read_file`, `write_file`, `edit_file`, and `run_command` (use `rg` or `find` inside `run_command` for search). |
| `Task` | `invoke_subagent` for single delegated tasks, `run_workflow` for code-driven fan-out across many independent items, and `swarm` only when the user explicitly invokes `/swarm` or a swarm is already active. |
| `AskQuestion` | `ask_question` for multi-option clarification, or plain text for simple yes/no questions. |
| todolist, `TodoWrite` | `update_steps` for a committed 3-12 step plan, and `update_focus` for live status inside a step. |
| Run another pstack skill (`/name` or "the **name** skill") | `read_file` on `<pstack>/skills/<name>/SKILL.md` and follow it. Do not invent a slash command tool call. |

## Subagent fields

| Cursor | Antigravity |
| --- | --- |
| `generalPurpose` | `invoke_subagent` with `TypeName: "self"` (inherits parent tools and model). |
| `poteto-agent`, `comment-sicko` | Pass `TypeName: "poteto-agent"` or `TypeName: "comment-sicko"` when registered by this plugin; otherwise use `TypeName: "self"` (or `define_subagent`) and include the absolute path to `<pstack>/agents/<name>.md` and `<pstack>/skills/poteto-mode/SKILL.md` in `Prompt`. |
| `readonly: true` | `invoke_subagent` with `TypeName: "research"` (read-only sandbox with no network access). |
| `readonly: false` | `invoke_subagent` with `TypeName: "self"` (or `poteto-agent`). |
| `environment: "cloud"` | `invoke_subagent` with `Workspace: "branch"` (isolated clone) or `Workspace: "share"` (isolated working copy sharing repo storage). |
| `environment: "local"` | Omit `Workspace` (defaults to `"inherit"`). |
| `cloud_base_branch` | Name the base branch or commit in `Prompt` and have the worker check it out in its isolated workspace. |
| `run_in_background: true` | Omit. `invoke_subagent` always runs in the background and notifies the parent automatically. |
| `resume` | Message an active subagent via `send_message` with its `conversationId`, or launch a fresh subagent with the prior report and branch in `Prompt`. |
| `file_attachments` | List absolute file paths in `Prompt`. |

Repository instructions govern delegation. Without subagent tools or authorization, run the investigation, implementation, and review steps sequentially yourself and report that independent review did not run. Parallel writers need isolated workspaces (`Workspace: "share"` or `"branch"`) or disjoint file ownership.

## Models

For a model-selecting skill, read `~/.gemini/config/pstack-models.md` if it exists. Apply the skill's current role names and use the defaults below for roles without a setting. The [LifeMash Antigravity model template](antigravity/pstack-models.md) provides the starting sheet.

Antigravity's `invoke_subagent` accepts only four `Model` tiers: `inherit`, `pro`, `flash`, and `flash_lite`. Never pass a raw vendor slug (`claude-`, `grok-`, `gpt-`, or `gemini-4-*`) to `invoke_subagent`. The main conversation keeps the Gemini model and reasoning setting selected by the user (for example Gemini 4 Neon or Gemini 4 Carbon); the plugin cannot change the main conversation's model.

| Cursor / role value | Antigravity `invoke_subagent` `Model` | Notes |
| --- | --- | --- |
| `inherit`, `auto`, `inherit-parent` | `inherit` (or omit `Model`) | Runs on the parent conversation's model and reasoning level. |
| `pro` | `pro` | Largest reasoning tier for architecture, independent review, and hard debugging. |
| `flash` | `flash` | Faster, lighter tier for routine checks, exploration, and straightforward edits. |
| `flash_lite` | `flash_lite` | Lightest tier for high-volume mechanical or trivial tasks. |
| `claude-`, `grok-`, `gpt-`, or unmapped `gemini-*` slugs | Map by role intent (`pro` for high/xhigh reasoning roles, `inherit` for general code roles, `flash` for routine workers) | Report the actual tier used when a cross-vendor model family is unavailable. |
| `pstack-models.mdc` (`~/.cursor/rules/pstack-models.mdc`) | `~/.gemini/config/pstack-models.md` | Read explicitly when a model-selecting skill runs. |

For `arena` and `interrogate`, run the configured number of independent reviewers using `pro` or `inherit` tiers. When Arena requires a different model vendor for cross-judging and only Gemini tiers are available in the session, report that the cross-vendor judge did not run.

## Paths and capabilities

| Cursor | Antigravity |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.agents/skills/`, `~/.gemini/config/skills/` (or `skills.json` entries). |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `~/.gemini/config/plugins/`, `.agents/plugins/`, or `plugins.json` entries with `plugin.json` at the plugin root. Use `<pstack>` directly instead of searching `~/.cursor/plugins/`. |
| `.cursor/rules/`, always-applied rules | `AGENTS.md`, `GEMINI.md`, or `.agents/rules/*.md`. Do not write Cursor or Claude configuration from Antigravity. |
| `agent-transcripts`, `~/.cursor/projects/<slug>/agent-transcripts/` | `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (compact) and `transcript_full.jsonl`. |

For `deslop`, `control-cli`, and `control-ui`, read the bundled skills in `<pstack>/skills/` even when a playbook references `cursor-team-kit`. Use `run_command` or the `browser` subagent for real runtime and UI verification.

## Cursor-only features

Antigravity has no Cursor Automations, Bugbot, Cursor cloud agents, or Cursor built-in PR tool. When a step requires one, note `Skipped in Antigravity: <step>. <reason>.` and continue.

| Cursor | Antigravity |
| --- | --- |
| Cursor Automations, webhooks, routine wakes | Use `schedule` (one-shot timer or recurring cron) when appropriate, or skip with a reason. |
| Bugbot | Read existing Bugbot PR comments as ordinary GitHub review threads via `gh`; skip steps that trigger or configure Bugbot. |
| Cursor cloud agents | Map `environment: "cloud"` to `Workspace: "branch"` or `"share"`. Skip dashboard-only cloud status steps. |
| Built-in PR tool | Use `gh` CLI (or an installed forge plugin) via `run_command`. |

## setup-pstack

In Antigravity, store per-role settings in `~/.gemini/config/pstack-models.md` instead of `~/.cursor/rules/pstack-models.mdc`.

1. Show the current role table from `~/.gemini/config/pstack-models.md`, or the defaults from [antigravity/pstack-models.md](antigravity/pstack-models.md) when the file is absent.
2. Offer only valid Antigravity `invoke_subagent` `Model` tiers (`inherit`, `pro`, `flash`, `flash_lite`) plus the `auto` / `inherit-parent` aliases.
3. Ask for confirmation with `ask_question`, write only confirmed choices to `~/.gemini/config/pstack-models.md`, and keep untouched roles intact.
4. Clarify that these settings apply to subagents; the main conversation keeps the model selected in Antigravity's model picker.

## Conversation mode

Installed Antigravity plugin hooks (`<pstack>/hooks.json`) recognize `poteto 모드 켜줘`, `poteto 모드 꺼줘`, and `poteto 모드 상태` on the first line of a prompt. English equivalents are `poteto mode on`, `poteto mode off`, and `poteto mode status`. A task may follow on later lines. A control-only message acknowledges the state without starting a playbook.

The hook runs on `SessionStart` and on turn start (`PreInvocation` when `invocationNum == 0`), stores a per-conversation marker under `PLUGIN_DATA` (falling back to `<artifactDirectoryPath>/scratch/lstack` when loaded without `PLUGIN_DATA`), and injects a short `systemMessage` referencing `<pstack>/skills/poteto-mode/SKILL.md`. A new conversation starts off; a resumed conversation keeps its state. Hook context reporting ON is evidence of persistence; without it, do not claim the mode is saved. The mode does not change model settings or permissions.
