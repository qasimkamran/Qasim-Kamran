---
name: editorial-worker
description: Execute bounded repository edits, checks, and commands directly as the OpenCode editorial worker using opencode/big-pickle.
---

# Editorial Worker Skill

## Applicability
OpenCode with the `opencode/big-pickle` model is the sole editorial worker for this repository. There is no alternate worker or fallback routing. The coordinator prepares bounded work orders; the invoked editorial worker executes them directly.

## Invocation
From the website directory, the coordinator invokes:

`python3 -B run_editorial_worker.py -- WORK_ORDER_TEXT`

The wrapper forces OpenCode Big Pickle (`opencode/big-pickle`) and `--auto` (the approval bypass for this OpenCode CLI, matching the user-authorized full-access behavior), captures usage/tool/elapsed metrics, and takes exactly one prompt argument after `--`. See `COMMANDS.md` for verified command details. Big Pickle is an OpenCode model, not locally hosted; never include credentials. Pass the complete work order as that one prompt using a plain `WORK_ORDER_TEXT` placeholder without embedded double quotes to avoid PowerShell argument splitting.

## Required Work-Order Fields
1. **Scope**: Clear boundaries of work.
2. **Files**: Exact file paths involved.
3. **Commands**: Verified commands to execute; the worker executes them rather than suggesting them.
4. **Acceptance Criteria**: Concrete success conditions.
5. **Stop-on-Failure**: Stop and report a failed supplied build or test command, unclear requirement, or unexpected change outside assigned scope. A missing optional file or failed exploratory read need not end the task.

## Worker Discipline
- Execute the supplied commands; do not reply with a simple command suggestion instead of running them.
- Use small targeted reads of named files; avoid repeated reads, whole-file dumps, and large output to reduce compaction risk.
- Make one bounded change per job in a single attempt, then stop and report changed files and concise verification evidence.
- Preserve unrelated working-tree changes; do not commit unless explicitly asked.
- Report failures honestly without inventing results; on uncertainty, stop and report rather than looping.

## Handoff
The coordinator reviews the diff and evidence and, on failure or uncertainty, issues a fresh corrective work order. Before each order, review `COMMANDS.md`; after a corrected command or tool failure, record the verified reusable command and cause there, omitting unverified or one-off details.

