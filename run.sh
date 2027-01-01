#!/bin/bash
# ./run.sh          start the app in the foreground with logs (Ctrl+C stops it)
# ./run.sh stop     stop a running copy
# ./run.sh status   print the URL and exit 0 only when the catalog is ready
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

# Serialize marker changes, not the lifetime of the app or the wait for shutdown.
lock_pid() {
  for _ in {1..20}; do
    if mkdir "$PID_FILE.lock" 2>/dev/null; then
      trap 'rmdir "$PID_FILE.lock"' EXIT
      return 0
    fi
    sleep 0.05
  done
  echo 'Catalog launcher busy.' >&2
  exit 1
}

unlock_pid() { trap - EXIT; rmdir "$PID_FILE.lock"; }
read_marker() { if [ -f "$PID_FILE" ]; then printf '%s' "$(<"$PID_FILE")"; fi; }

clear_marker() { # Caller owns the lock. A concurrent start may have replaced this copy.
  if [ -f "$PID_FILE" ] && [ "$(read_marker)" != "$marker" ]; then
    echo 'Catalog process changed; leaving its PID file intact.' >&2
    return 1
  fi
  rm -f "$PID_FILE"
}

running_pid() { # prints the pid of a running copy, or nothing
  # The file holds "<pid> <start time>". A pid alone is not enough: after a reboot the same
  # number can belong to some other program, which stop must never touch.
  local pid="" when=""
  read -r pid when <<< "$marker"
  case "$pid" in ''|0*|1|*[!0-9]*) return 0 ;; esac
  if [ -n "$when" ] && [ "$(started "$pid")" = "$when" ]; then echo "$pid"; fi
}

kill_tree() { # kill_tree <pid>: stop a process and everything it started
  local child
  for child in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$child"; done
  kill -TERM "$1" 2>/dev/null || true
}

# A socket can already be bound without answering connections. Probe the actual bind.
port_free() {
  node -e '
    const probe = require("node:net").createServer(socket => socket.destroy());
    probe.on("error", () => { process.exitCode = 1; });
    probe.listen({ host: "127.0.0.1", port: Number(process.argv[1]), exclusive: true }, () => probe.close());
  ' "$PORT"
}

ready() {
  node -e '
    const url = process.argv[1] + require("./app.json").healthPath;
    fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000) })
      .then(async res => { if (res.status !== 200 || (await res.json()).ready !== true) process.exitCode = 1; })
      .catch(() => { process.exitCode = 1; });
  ' "$URL"
}

case "${1:-start}" in
  start|stop)
    mkdir -p .data
    lock_pid
    marker=$(read_marker)
    pid=$(running_pid) ;;
esac

case "${1:-start}" in
  start)
    [ -z "$pid" ] || { echo "Already running (pid $pid) at $URL. Use ./run.sh stop first." >&2; exit 1; }
    port_free || { echo "Cannot start: port $PORT is unavailable." >&2; exit 1; }
    echo "Starting on $URL (log: $LOG_FILE). Ctrl+C stops it."
    pnpm run dev > >(tee -a "$LOG_FILE") 2>&1 &
    pid=$!
    marker="$pid $(started "$pid")"
    printf '%s\n' "$marker" > "$PID_FILE"
    unlock_pid
    trap 'kill_tree "$pid"; wait "$pid" 2>/dev/null || true' INT TERM
    code=0
    wait "$pid" || code=$?
    trap - INT TERM
    lock_pid
    clear_marker || true
    exit "$code" ;;
  stop)
    if [ -z "$pid" ]; then
      port_free || { echo "Cannot stop: no verified process for port $PORT." >&2; exit 1; }
      clear_marker
      echo "Not running."
      exit 0
    fi
    kill_tree "$pid"
    unlock_pid
    for _ in {1..10}; do
      if ! kill -0 "$pid" 2>/dev/null && port_free; then
        lock_pid
        clear_marker
        echo "Stopped."
        exit 0
      fi
      sleep 0.5
    done
    echo "Cannot confirm stop: pid $pid or port $PORT is still active." >&2
    exit 1 ;;
  status)
    if ready; then echo "$URL"; exit 0; fi
    echo "Catalog not ready at $URL." >&2
    exit 1 ;;
  *)
    sed -n '2,5p' "$0"; exit 1 ;;
esac
