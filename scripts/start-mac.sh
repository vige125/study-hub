#!/bin/zsh
set -eu
ROOT="${0:A:h:h}"
NODE="$1"
STATE="$HOME/Library/Application Support/Study Hub"
mkdir -p "$STATE"
if ! /usr/bin/curl -fsS http://localhost:8000/api/status 2>/dev/null | /usr/bin/grep -q '"app":"study-hub"'; then
  cd "$ROOT"
  "$NODE" --env-file-if-exists=.env server/server.js > "$STATE/server.log" 2>&1 &
  echo $! > "$STATE/server.pid"
  for attempt in {1..30}; do
    if /usr/bin/curl -fsS http://localhost:8000/api/status 2>/dev/null | /usr/bin/grep -q '"app":"study-hub"'; then
      break
    fi
    sleep 0.2
  done
fi
if /usr/bin/curl -fsS http://localhost:8000/api/status 2>/dev/null | /usr/bin/grep -q '"app":"study-hub"'; then
  /usr/bin/open -a Safari http://localhost:8000
else
  /usr/bin/osascript -e 'display alert "Study Hub could not start" message "Port 8000 may be in use. Stop the old server and open Study Hub again."'
  exit 1
fi
