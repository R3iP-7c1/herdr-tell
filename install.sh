#!/bin/sh
# Copy the mod into the Herdr app home, check it, and print the keybinding.
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
dest="$home/mods/tell"

mkdir -p "$dest"
cp "$root/mods/tell/main.js" "$root/mods/tell/mod.json" "$dest/"
if [ -f "$root/mods/tell/preview.png" ]; then
  cp "$root/mods/tell/preview.png" "$dest/"
fi

herdr-app check "$dest"

printf '\nAdd this under "global" in %s/keys.json (merge, do not replace):\n' "$home"
printf '  "ctrl-shift-y": "mod.open:tell"\n'
