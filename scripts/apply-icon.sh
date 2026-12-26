#!/bin/zsh
set -eu
ROOT="${0:A:h:h}"
APP="$1"
cp "$ROOT/assets/StudyHub.icns" "$APP/Contents/Resources/StudyHub.icns"
PLIST="$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleIconFile StudyHub" "$PLIST" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :CFBundleIconFile string StudyHub" "$PLIST"
touch "$APP"
