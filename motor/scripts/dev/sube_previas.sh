#!/usr/bin/env bash
# Deja los archivos de una carpeta en la rama «previas», dentro de <id>/ (28-12-2026). Uso: sube_previas.sh <carpeta> <id>. Varias máquinas suben a la vez: si otra se adelanta, se repite.
set -uo pipefail
D="$1"; ID="$2"; R="${GITHUB_REPOSITORY:?}"
for f in "$D"/*; do
  [ -f "$f" ] || continue; n="$(basename "$f")"; base64 -w0 "$f" > /tmp/b64
  for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
    sha="$(gh api "repos/$R/contents/$ID/$n?ref=previas" --jq .sha 2>/dev/null || true)"; case "$sha" in *[!0-9a-f]*) sha="";; esac
    jq -n --rawfile c /tmp/b64 --arg m "previa $ID: $n" --arg s "$sha" '{message:$m,branch:"previas",content:$c} + (if $s=="" then {} else {sha:$s} end)' > /tmp/body.json
    gh api -X PUT "repos/$R/contents/$ID/$n" --input /tmp/body.json --jq .content.path 2>/tmp/err && break
    [ "$i" = 12 ] && { cat /tmp/err; exit 1; }; sleep $(( (RANDOM % 7) + i ))
  done
done
