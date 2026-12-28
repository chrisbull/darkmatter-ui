#!/bin/bash
# ./run.sh          start the app in the foreground with logs (Ctrl+C stops it)
# ./run.sh stop     stop a running copy
# ./run.sh status   print the URL and exit 0 when the app answers, else exit 1
# ./run.sh mcp      serve the read-only catalog over stdio
set -euo pipefail
cd "$(dirname "$0")"
if [ -x "$PWD/.data/runtime/bin/node" ]; then
  export PATH="$PWD/.data/runtime/bin:$PATH"
fi
if [ "${1:-}" = mcp ]; then
  exec node tools/mcp/server.mjs
fi

PORT=$(node -e 'console.log(JSON.parse(require("fs").readFileSync("app.json", "utf8")).port)')
URL="http://127.0.0.1:$PORT"
PID_FILE=.data/app.pid
LOG_FILE=.data/app.log

started() { ps -o lstart= -p "$1" 2>/dev/null | tr -s ' ' '_'; }   # start time of a pid, as one word

running_pid() { # prints the pid of a running copy, or nothing
  # The file holds "<pid> <start time>". A pid alone is not enough: after a reboot the same
  # number can belong to some other program, which stop must never touch.
  local pid="" when=""
  [ -f "$PID_FILE" ] || return 0
  read -r pid when < "$PID_FILE" || true
  case "$pid" in ''|*[!0-9]*) return 0 ;; esac
  if [ -n "$when" ] && [ "$(started "$pid")" = "$when" ]; then echo "$pid"; fi
}

kill_tree() { # kill_tree <pid>: stop a process and everything it started
  local child
  for child in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$child"; done
  kill -TERM "$1" 2>/dev/null || true
}

answers() { curl -s -o /dev/null -m 2 "$URL"; }

case "${1:-start}" in
  start)
    pid=$(running_pid)
    [ -z "$pid" ] || { echo "Already running (pid $pid) at $URL. Use ./run.sh stop first." >&2; exit 1; }
    mkdir -p .data
    echo "Starting on $URL (log: $LOG_FILE). Ctrl+C stops it."
    pnpm run dev > >(tee -a "$LOG_FILE") 2>&1 &
    pid=$!
    echo "$pid $(started "$pid")" > "$PID_FILE"
    trap 'kill_tree "$pid"; wait "$pid" 2>/dev/null || true; rm -f "$PID_FILE"; exit 130' INT TERM
    code=0
    wait "$pid" || code=$?
    rm -f "$PID_FILE"
    exit "$code" ;;
  stop)
    pid=$(running_pid)
    if [ -z "$pid" ]; then rm -f "$PID_FILE"; echo "Not running."; exit 0; fi
    kill_tree "$pid"
    for _ in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
    rm -f "$PID_FILE"
    echo "Stopped." ;;
  status)
    if answers; then echo "$URL"; exit 0; fi
    echo "Not running ($URL does not answer)." >&2
    exit 1 ;;
  *)
    sed -n '2,5p' "$0"; exit 1 ;;
esac
