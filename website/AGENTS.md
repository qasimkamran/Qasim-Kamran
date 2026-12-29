# AGENTS.md - Coordinator & OpenCode Editorial Worker

## Roles
- **Coordinator**: Plans, performs targeted read-only inspection, prepares bounded work orders, and reviews worker results.
- **Editorial worker**: OpenCode running with `--agent editorial-worker --model opencode/big-pickle`. It is the sole editorial worker for this repository; it executes the bounded work order directly and never delegates, spawns another worker, or asks for a command.

## Invocation
From the website directory, the coordinator prepares a bounded work order and invokes:

`python3 -B run_editorial_worker.py -- WORK_ORDER_TEXT`

The wrapper forces OpenCode Big Pickle (`opencode/big-pickle`) and `--auto` (the approval bypass for this OpenCode CLI, matching the user-authorized full-access behavior), captures usage/tool/elapsed metrics, and takes exactly one prompt argument after `--`. See `COMMANDS.md` for verified command details. Big Pickle is an OpenCode model, not locally hosted; do not put credentials in these instructions or work orders. Pass the work order as that one prompt using a plain `WORK_ORDER_TEXT` placeholder without embedded double quotes to avoid PowerShell argument splitting.

## Required Work-Order Fields
1. **Scope**: Clear boundaries of work.
2. **Files**: Exact file paths involved.
3. **Commands**: Verified commands to execute; the worker executes them rather than suggesting them.
4. **Acceptance Criteria**: Concrete success conditions.
5. **Stop-on-Failure**: Stop and report a failed supplied build or test command, unclear requirement, or unexpected change outside assigned scope. A missing optional file or failed exploratory read need not end the task.

## Worker Execution Rules
- Execute the supplied commands directly. Never reply with a simple command suggestion in place of running it.
- Use small targeted reads of explicitly named files; avoid repeated reads, whole-file dumps, and large output to reduce compaction risk.
- Make one bounded change per job in a single attempt, then stop and report changed files and concise verification evidence.
- Preserve unrelated working-tree changes; do not commit unless explicitly asked.
- Report failures honestly without inventing results; on uncertainty, stop and report instead of looping or improvising.

## Coordinator Review and Handoff
- Review the diff and evidence after each job. On failure or uncertainty, issue a fresh corrective work order rather than asking the worker to loop.
- Before each worker order, review `COMMANDS.md`. After a corrected command or tool failure, record the verified reusable command and cause in `COMMANDS.md`; omit unverified or one-off details.

