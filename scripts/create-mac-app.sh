#!/bin/zsh
set -eu
ROOT="${0:A:h:h}"
NODE="$(command -v node)"
TARGET="${1:-$HOME/Desktop/Study Hub.app}"
if [[ -e "$TARGET" ]]; then
  echo "Launcher already exists at $TARGET. Remove it first if you want to rebuild it."
  exit 1
fi
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT
python3 - "$ROOT/scripts/start-mac.sh" "$NODE" "$TEMP/launcher.applescript" <<'PY'
import json, shlex, sys
command = shlex.join([sys.argv[1], sys.argv[2]])
source = 'do shell script ' + json.dumps(command) + '\n'
open(sys.argv[3], 'w').write(source)
PY
/usr/bin/osacompile -o "$TARGET" "$TEMP/launcher.applescript"
"$ROOT/scripts/apply-icon.sh" "$TARGET"
echo "Created $TARGET"
