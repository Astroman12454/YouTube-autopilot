#!/usr/bin/env bash
# Guarda published.json de un episodio en la rama renders sin bajarla (pesa más de 1 GB): solo nombres, con reintentos si otro la mueve.
# Uso (en Actions, con GH_TOKEN): scripts/dev/save_published.sh <id> <archivo> ["mensaje"]
set -uo pipefail
ID="$1"; F="$2"; MSG="${3:-publicado: $1}"; IDX="$(mktemp -u)"
for i in 1 2 3 4 5 6 7 8; do
  git fetch -q --depth=1 --filter=blob:none origin renders || { sleep $((i * 3)); continue; }
  P="$(git rev-parse FETCH_HEAD)"
  export GIT_INDEX_FILE="$IDX"; rm -f "$IDX"; git read-tree "$P"
  B="$(git hash-object -w "$F")"; git update-index --add --cacheinfo "100644,$B,cutaway_out/$ID/published.json"
  C="$(git commit-tree "$(git write-tree --missing-ok)" -p "$P" -m "$MSG")"; unset GIT_INDEX_FILE; rm -f "$IDX"
  git push -q origin "$C:refs/heads/renders" && exit 0
  sleep $((i * 4))
done
echo "::error::No se pudo guardar published.json de $ID en la rama renders"; exit 1
