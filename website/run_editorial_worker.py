"""Run one OpenCode editorial-worker job and append local CSV metrics."""

import csv
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
import time
import uuid

HERE = Path(__file__).resolve().parent
ROOT = HERE
CSV_PATH = HERE / 'editorial-worker-jobs.csv'
LOCK_PATH = HERE / '.editorial-worker.lock'
MODEL = 'opencode/big-pickle'
AGENT = 'editorial-worker'

HEADER = [
    'job/session ID',
    'UTC start',
    'model',
    'input tokens',
    'cached input tokens',
    'output tokens',
    'reasoning tokens',
    'tool calls',
    'command attempts',
    'command failures',
    'retry loops',
    'elapsed wall seconds',
    'output tokens per wall second',
    'compactions',
    'outcome',
    'notes',
]

USAGE = 'python3 -B run_editorial_worker.py -- WORK_ORDER_TEXT'


def main():
    if Path.cwd().resolve() != ROOT.resolve():
        return usage_error('Run from the project root.')
    args = sys.argv[1:]
    if len(args) != 2 or args[0] != '--' or not args[1].strip():
        return usage_error('Pass exactly one nonempty work-order prompt after --.')
    prompt = args[1]

    start_utc = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    start_mono = time.monotonic()
    session_id = ''
    notes = ['tok/s is wall-clock, not decode TPS']
    live = LiveStats()
    diagnostics = {'text': '', 'chars': 0}

    command = [
        'opencode', 'run', '--auto', '--agent', AGENT,
        '--model', MODEL, '--format', 'json', '--', prompt,
    ]
    try:
        proc = subprocess.Popen(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding='utf-8',
            errors='replace',
            bufsize=1,
        )
    except OSError as error:
        rc = 1
        notes.append('Launch failed: ' + (type(error).__name__))
    else:
        stderr_thread = threading.Thread(target=drain_stderr, args=(proc.stderr, diagnostics), daemon=True)
        stderr_thread.start()
        printed_text = False
        for line in proc.stdout:
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if not isinstance(event, dict):
                continue
            if not session_id:
                sid = event.get('sessionID')
                if isinstance(sid, str) and sid.strip():
                    session_id = sid.strip()
            event_type = event.get('type')
            if event_type == 'text':
                text = event.get('text')
                if text is None:
                    part = event.get('part')
                    if isinstance(part, dict) and part.get('type') == 'text':
                        text = part.get('text')
                if isinstance(text, str) and text:
                    print(text, end='', flush=True)
                    printed_text = True
            elif event_type == 'tool_use':
                print('[tool:' + clean_name(tool_name(event)) + ']', file=sys.stderr, flush=True)
                live.observe_tool(event)
            elif event_type == 'error':
                diag = extract_error_diag(event)
                if diag:
                    remember_diag(diagnostics, diag)
        if printed_text:
            print(flush=True)
        rc = proc.wait()
        stderr_thread.join(timeout=1)

    elapsed = round(time.monotonic() - start_mono, 1)
    usage = {'input': None, 'cached': None, 'output': None, 'reasoning': None}
    compactions = None
    stats = None
    if session_id:
        export_data, export_error = fetch_export(session_id)
        if export_error:
            notes.append(export_error)
        elif export_data is not None:
            usage, compactions, stats = parse_export(export_data)
            if usage['input'] is None and usage['output'] is None:
                usage = {'input': None, 'cached': None, 'output': None, 'reasoning': None}
                notes.append('Export usage unavailable')
    else:
        notes.append('No session ID in stream')

    if stats is None:
        stats = live
        notes.append('Tool counts from live events')

    outcome = 'Complete' if rc == 0 else 'Failed'
    if rc != 0 and diagnostics['text']:
        notes.append('OpenCode error: ' + diagnostics['text'])
        print('OpenCode error: ' + diagnostics['text'], file=sys.stderr, flush=True)
    output_tokens = usage['output']
    tok_per_sec = None
    if output_tokens is not None and elapsed > 0:
        tok_per_sec = round(output_tokens / elapsed, 2)

    job_id = session_id or 'local-' + uuid.uuid4().hex[:8]
    row = [
        job_id,
        start_utc,
        MODEL,
        blank(usage['input']),
        blank(usage['cached']),
        blank(output_tokens),
        blank(usage['reasoning']),
        blank(stats.tool_calls),
        blank(stats.command_attempts),
        blank(stats.command_failures),
        blank(stats.retry_loops),
        blank(elapsed),
        blank(tok_per_sec),
        blank(compactions),
        outcome,
        '; '.join(notes),
    ]
    try:
        append_row(row)
    except OSError as error:
        print('Metrics append failed: ' + type(error).__name__, file=sys.stderr, flush=True)

    tok_label = 'n/a' if tok_per_sec is None else str(tok_per_sec)
    print(
        f'Outcome: {outcome}; elapsed {elapsed}s; output tok/s {tok_label} '
        '(wall-clock, not decode TPS).',
        file=sys.stderr,
        flush=True,
    )
    return rc


def usage_error(message):
    print(message, file=sys.stderr)
    print('Usage: ' + USAGE, file=sys.stderr)
    return 2


def drain_stderr(pipe, diagnostics):
    """Consume stderr to prevent deadlock; keep a bounded sanitized diagnostic."""
    for line in pipe:
        sanitized = sanitize_diag(line)
        if sanitized:
            remember_diag(diagnostics, sanitized)


def fetch_export(session_id):
    try:
        proc = subprocess.run(
            ['opencode', 'export', session_id],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            encoding='utf-8',
            errors='replace',
            timeout=60,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None, 'Export unavailable'
    if proc.returncode != 0:
        return None, 'Export unavailable'
    try:
        data = json.loads(proc.stdout)
    except ValueError:
        return None, 'Export parse unavailable'
    if not isinstance(data, (dict, list)):
        return None, 'Export usage unavailable'
    return data, None


def parse_export(data):
    info = data.get('info') if isinstance(data, dict) else None
    tokens = info.get('tokens') if isinstance(info, dict) else None
    if not isinstance(tokens, dict):
        tokens = data.get('tokens') if isinstance(data, dict) else None
    if not isinstance(tokens, dict):
        tokens = {}
    cache = tokens.get('cache')
    if not isinstance(cache, dict):
        cache = {}
    usage = {
        'input': as_int(tokens.get('input')),
        'cached': as_int(cache.get('read')),
        'output': as_int(tokens.get('output')),
        'reasoning': as_int(tokens.get('reasoning')),
    }

    messages = data.get('messages') if isinstance(data, dict) else data
    if not isinstance(messages, list):
        messages = []
    stats = LiveStats()
    compactions = 0
    saw_parts = False
    for message in messages:
        if not isinstance(message, dict):
            continue
        parts = message.get('parts')
        found_compaction = False
        if isinstance(parts, list):
            for part in parts:
                if not isinstance(part, dict):
                    continue
                saw_parts = True
                if is_compaction_part(part):
                    compactions += 1
                    found_compaction = True
                elif part.get('type') == 'tool':
                    stats.observe_tool(part)
        if not found_compaction and message.get('type') == 'compaction':
            compactions += 1
    return usage, (compactions or None), (stats if saw_parts else None)


class LiveStats:
    def __init__(self):
        self.tool_calls = 0
        self.command_attempts = 0
        self.command_failures = 0
        self.retry_loops = 0
        self.last_failed = False

    def observe_tool(self, obj):
        part = obj.get('part') if isinstance(obj, dict) else None
        item = part if isinstance(part, dict) and part.get('type') == 'tool' else obj
        if not isinstance(item, dict):
            item = {}
        self.tool_calls += 1
        is_bash = is_bash_tool(clean_name(tool_name(item)))
        state = item.get('state')
        if not isinstance(state, dict):
            state = {}
        metadata = state.get('metadata')
        if not isinstance(metadata, dict):
            metadata = {}
        exit_code = metadata.get('exit')
        if exit_code is not None and as_int(exit_code) is None:
            exit_code = -1
        failed = is_failure(state.get('status'), is_bash, exit_code)
        if is_bash:
            self.command_attempts += 1
            if self.last_failed:
                self.retry_loops += 1
            if failed:
                self.command_failures += 1
            self.last_failed = failed


def is_compaction_part(part):
    if part.get('type') == 'compaction':
        return True
    if part.get('compaction'):
        return True
    state = part.get('state')
    if isinstance(state, dict) and (state.get('type') == 'compaction' or state.get('compaction')):
        return True
    return False


def is_failure(status, is_bash, exit_code):
    bad_status = status is not None and status != 'completed'
    bad_exit = is_bash and exit_code not in (None, 0)
    return bad_status or bad_exit


def is_bash_tool(name):
    return name.lower() in ('bash', 'shell')


def tool_name(obj):
    for key in ('tool', 'name'):
        value = obj.get(key)
        if isinstance(value, str) and value:
            return value
    part = obj.get('part')
    if isinstance(part, dict):
        for key in ('tool', 'name'):
            value = part.get(key)
            if isinstance(value, str) and value:
                return value
    return 'tool'


def clean_name(name):
    return str(name)[:40].splitlines()[0].strip() or 'tool'


def sanitize_diag(text, limit=200):
    if not isinstance(text, str):
        return ''
    cleaned = ' '.join(text.replace('\x00', ' ').split()).strip()
    if not cleaned:
        return ''
    if len(cleaned) > limit:
        cleaned = cleaned[:limit - 3] + '...'
    return cleaned


def remember_diag(diagnostics, text, limit=400):
    cleaned = sanitize_diag(text, limit=200)
    if not cleaned:
        return
    if not diagnostics.get('text'):
        diagnostics['text'] = cleaned
        diagnostics['chars'] = len(cleaned)
        return
    remaining = limit - diagnostics['chars']
    if remaining <= 2:
        return
    prefix = ' | '
    room = remaining - len(prefix)
    if room <= 0:
        return
    extra = cleaned[:room]
    if len(cleaned) > room:
        extra = extra[: max(0, room - 3)] + '...'
    diagnostics['text'] += prefix + extra
    diagnostics['chars'] = len(diagnostics['text'])


def extract_error_diag(event):
    if not isinstance(event, dict):
        return ''
    for key in ('error', 'message'):
        value = event.get(key)
        if isinstance(value, str):
            diag = sanitize_diag(value)
            if diag:
                return diag
        if isinstance(value, dict):
            for subkey in ('message', 'name', 'type', 'code'):
                sub = value.get(subkey)
                if isinstance(sub, str):
                    diag = sanitize_diag(sub)
                    if diag:
                        return diag
    part = event.get('part')
    if isinstance(part, dict):
        return extract_error_diag(part)
    return ''


def as_int(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str) and value.strip().isdigit():
        return int(value.strip())
    return None


def blank(value):
    return '' if value is None else value


def append_row(row):
    with open(LOCK_PATH, 'a+', encoding='utf-8') as lock_file:
        if os.name == 'nt':
            import msvcrt
            lock_file.seek(0)
            msvcrt.locking(lock_file.fileno(), msvcrt.LK_LOCK, 1)
        try:
            first_use = not CSV_PATH.exists() or CSV_PATH.stat().st_size == 0
            with open(CSV_PATH, 'a', encoding='utf-8', newline='') as target:
                writer = csv.writer(target)
                if first_use:
                    writer.writerow(HEADER)
                writer.writerow(row)
        finally:
            if os.name == 'nt':
                lock_file.seek(0)
                msvcrt.locking(lock_file.fileno(), msvcrt.LK_UNLCK, 1)


if __name__ == '__main__':
    sys.exit(main())

