#!/usr/bin/env bash
# Puts the provider from the environment into the imprint and the privacy policy; stops when something is missing.
set -euo pipefail

names=(OPERATOR_NAME OPERATOR_STREET OPERATOR_CITY OPERATOR_COUNTRY OPERATOR_EMAIL)
for name in "${names[@]}"; do
  [[ -n "${!name:-}" ]] || { echo "$name fehlt" >&2; exit 1; }
done

for page in site/impressum.html site/datenschutz.html; do
  filled=$(envsubst "$(printf '${%s} ' "${names[@]}")" < "$page")
  printf '%s\n' "$filled" > "$page"
done
