# COMMANDS.md - Rolling Command Corpus

Verified commands for this repository; record reusable corrections here after a command failure is resolved, and omit unverified or one-off commands.

## Editorial Worker
- `python3 -B run_editorial_worker.py -- WORK_ORDER_TEXT`
  Verified on Linux from the website directory. The wrapper requires cwd equal to the website directory, forces OpenCode Big Pickle (`opencode/big-pickle`) and `--auto`, and captures usage/tool/elapsed metrics. Pass the complete work order as the single prompt argument after `--` without embedded double quotes.
- `python -X utf8 -B run_editorial_worker.py -- WORK_ORDER_TEXT`
  On Windows, launch with `-X utf8`: without it, streaming worker output can raise a cp1252 `UnicodeEncodeError`. On Linux the `python` alias is absent and fails with `python: command not found`.
- The editorial worker is registered as `.opencode/agents/editorial-worker.md` in the website directory. OpenCode V2 discovers project agents only under `.opencode/agents/`; a missing file causes `Agent not found: "editorial-worker"`.
- The installed OpenCode V2 CLI has no `agent list` subcommand (`opencode agent list` fails with `Unexpected positional argument: "list"`); `opencode --help` is the verified subcommand check.
- The installed `opencode run` does not accept `--prompt`; pass the complete work order as the positional message after the options (not via `--prompt`).

## Website Server
- `pm2 startOrRestart ecosystem.config.cjs --update-env` (run from `website/`)
  Verified on Linux. Use this instead of `pm2 restart qasim-website --update-env`: a plain restart keeps the old process environment, which had a stale `BLOG_CONTENT_PATH` and caused `/competencies` to return HTTP 500 with `spawn git ENOENT`. Reloading the ecosystem config applies the current `BLOG_CONTENT_PATH` and returns HTTP 200.

