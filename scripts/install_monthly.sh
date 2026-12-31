#!/bin/bash
# Run the summary automatically on the 1st, 11th and 21st at 12:30 (macOS only; see the README for Linux).
# It runs on waking if the Mac was asleep.
# Three times a month, because some tools delete chats after about 30 days. No AI, no network. Undo: install_monthly.sh --remove
set -euo pipefail
[ "$(uname)" = Darwin ] || { echo "This installer is for macOS. The README has a cron line for Linux."; exit 1; }
name=com.user.year-with-ai; plist="$HOME/Library/LaunchAgents/$name.plist"
here="$(cd "$(dirname "$0")" && pwd -P)"
launchctl bootout "gui/$(id -u)/$name" 2>/dev/null || true
if [ "${1:-}" = "--remove" ]; then rm -f "$plist"; echo "Removed. Your saved summaries are still in ~/.year-with-ai."; exit 0; fi
mkdir -p "$HOME/.year-with-ai"
day() { echo "<dict><key>Day</key><integer>$1</integer><key>Hour</key><integer>12</integer><key>Minute</key><integer>30</integer></dict>"; }
cat > "$plist" <<XML
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$name</string>
<key>ProgramArguments</key><array><string>/usr/bin/python3</string><string>-I</string><string>$here/capture.py</string></array>
<key>StartCalendarInterval</key><array>$(day 1)$(day 11)$(day 21)</array>
<key>ProcessType</key><string>Background</string>
<key>StandardOutPath</key><string>/dev/null</string>
<key>StandardErrorPath</key><string>$HOME/.year-with-ai/errors.log</string>
</dict></plist>
XML
plutil -lint "$plist" >/dev/null && launchctl bootstrap "gui/$(id -u)" "$plist"
echo "Installed: runs on the 1st, 11th and 21st at 12:30."
