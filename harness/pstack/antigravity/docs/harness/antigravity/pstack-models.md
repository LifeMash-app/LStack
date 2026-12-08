# LifeMash pstack model configuration for Antigravity

# Role values use Antigravity invoke_subagent Model tiers: inherit, pro, flash, flash_lite.
# auto and inherit-parent map to inherit (follow the parent conversation's selected Gemini model).
# Panel entries each run one delegate, subject to repository authorization.
# budget: medium (balanced)
feature, refactoring: inherit
bug-fix: inherit
perf-issue: pro
hillclimb: pro
judgment and prose: inherit
arena runners: pro, inherit
arena cross-judge pool: inherit-parent
swarm workers: flash
interrogate reviewers: pro, inherit
