#!/usr/bin/env bash
# =====================================================================================
#  Digital Investment Studio: AI digital securities platform (demo with mock data)
# =====================================================================================
#  ./start.sh            start in the background, wait until it answers, print the links, open the marketplace
#  ./start.sh --fg      run in this terminal instead (Ctrl+C stops it)
#  ./start.sh --stop     stop it
#  ./start.sh --status   is it running?
#  ./start.sh --logs     follow the log
#  ./start.sh --test     start (if needed) and run the end-to-end smoke test
#  ./start.sh --no-open  do not open the browser (it opens the Studio's Investment Templates marketplace by default)
#  PORT=3521 ./start.sh  use another port (default 3520)
#
#  Needs only Node.js 18+ (no npm install). Data is mock and lives in memory:
#  restarting the server, or "Reset demo data" in the Control room, restores it.
# =====================================================================================
set -euo pipefail
cd "$(dirname "$0")"

PORT="${PORT:-3520}"
RUN="$PWD/.run"; PID="$RUN/server.pid"; LOG="$RUN/server.log"
mkdir -p "$RUN"
say()  { printf '\033[1;36m[securities]\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m[securities]\033[0m %s\n' "$*" >&2; exit 1; }
pid_running() { [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; }
healthy() { curl -s -m 1 "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1; }
ours() { curl -s -m 1 "http://127.0.0.1:${PORT}/healthz" 2>/dev/null | grep -q '"app":"investment-studio"'; }
open_url() { # Windows browser from WSL, else Linux/macOS
  if command -v cmd.exe >/dev/null 2>&1; then cmd.exe /c start "" "$1" >/dev/null 2>&1
  elif command -v wslview >/dev/null 2>&1; then wslview "$1"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$1" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then open "$1"; fi; }

links() {
  say "Ready. Open these in your browser:"
  echo
  echo "   Home ............ http://127.0.0.1:${PORT}/index.html   (/ opens the marketplace)"
  echo "   Studio .......... http://127.0.0.1:${PORT}/studio#marketplace     (START HERE: Investment Templates marketplace)"
  echo "   Launch studio ... http://127.0.0.1:${PORT}/launch     (AI Investment Factory wizard)"
  echo "   Investor portal . http://127.0.0.1:${PORT}/portal     (branded storefront, sandbox)"
  echo "   Broker portal ... http://127.0.0.1:${PORT}/broker     (desk + onboarding wizard)"
  echo "   Control room .... http://127.0.0.1:${PORT}/control    (KPIs, exceptions, AI guardrails, audit)"
  echo "   Backend ......... http://127.0.0.1:${PORT}/backend    (this app's server: analytics, AI backend, data & AI pipeline)"
  echo "   (Old links to http://127.0.0.1:3510 now forward here. The older crypto demo starts only with ../start.sh --trading)"
  echo
  say "Voice guide: click once on the page, then Jarvis speaks (button top right turns it off)."
  say "Stop with ./start.sh --stop"
}

case "${1:-}" in
  --stop)   if pid_running; then kill "$(cat "$PID")"; rm -f "$PID"; say "Stopped."; else say "Not running."; fi; exit 0 ;;
  --status) if pid_running; then say "Running (pid $(cat "$PID")) on port $PORT"; curl -s "http://127.0.0.1:${PORT}/healthz"; echo; else say "Not running."; fi; exit 0 ;;
  --logs)   touch "$LOG"; exec tail -n 50 -f "$LOG" ;;
  -h|--help) sed -n '2,16p' "$0"; exit 0 ;;
  ""|--fg|--test|--no-open) ;;
  *) fail "Unknown option: $1 (try --help)" ;;
esac

# 1. Node.js 18+
command -v node >/dev/null 2>&1 || fail "Node.js is not installed. Get version 18 or newer from https://nodejs.org"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || fail "Node.js 18+ needed (found $(node -v))."

# 2. Foreground mode
if [ "${1:-}" = "--fg" ]; then say "Starting on http://127.0.0.1:${PORT} (Ctrl+C to stop)"; exec env PORT="$PORT" node server.js; fi

# 3. Background mode (already running? just show the links)
if pid_running && ours; then
  say "Already running (pid $(cat "$PID"))."
else
  if healthy; then ours && fail "The Studio already runs on port ${PORT} but not from this folder. Stop it first." || fail "Port ${PORT} is used by another program (not the Studio). Try: PORT=3521 ./start.sh"; fi
  say "Starting in the background (log: .run/server.log)…"
  # setsid: own session, so the server survives the terminal (or a one-shot `wsl bash -c`) closing
  if command -v setsid >/dev/null 2>&1; then setsid nohup env PORT="$PORT" node server.js >"$LOG" 2>&1 </dev/null &
  else nohup env PORT="$PORT" node server.js >"$LOG" 2>&1 </dev/null & fi
  echo $! >"$PID"
  for _ in $(seq 1 20); do healthy && break; pid_running || { cat "$LOG"; fail "The server stopped during startup."; }; sleep 0.3; done
  healthy || fail "No answer on port ${PORT}; see .run/server.log"
fi

# 4. Optional smoke test
if [ "${1:-}" = "--test" ]; then node scripts/smoke.mjs "http://127.0.0.1:${PORT}"; fi
links
if [ "${1:-}" = "" ] && [ -z "${NO_OPEN:-}" ]; then
  say "Opening the Studio's Investment Templates marketplace in your browser…"
  open_url "http://127.0.0.1:${PORT}/studio#marketplace"
fi
