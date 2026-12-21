#!/bin/sh
# Writes the public settings of the app into runtime-settings.js when the nginx container starts.
# The page loads that file before the app, and the app reads it through `readRuntimeSetting`
# (app/lib/runtime-settings.ts). nginx serves it with no-store.
#
# The settings never go into the hashed JS files: those keep their name when a value changes and
# are cached for a year by browsers and CDNs, so a new value would never reach a visitor.
#
# Each VITE_<name> variable becomes window.ENV.<name>. A variable that is not set is written empty,
# which the app reads as unset. Line breaks are dropped, and \ and " are escaped, so any value
# keeps the file valid JavaScript. Only the names listed below are written: the file is public,
# so a variable that is not listed never leaves the container.
set -eu

target="${RUNTIME_SETTINGS_FILE:-/usr/share/nginx/html/runtime-settings.js}"

{
  printf 'window.ENV = {\n'
  for name in API_URL; do
    # printenv exits 1 for an unset variable: the value is then empty
    value=$(printenv "VITE_$name" | tr -d '\r\n' | sed 's/[\\"]/\\&/g' || true)
    printf '  "%s": "%s",\n' "$name" "$value"
  done
  printf '};\n'
} > "$target"
