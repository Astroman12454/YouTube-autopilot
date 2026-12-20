#!/usr/bin/env bash
# Sube a main el commit que ya está hecho, aunque otro flujo haya subido algo mientras tanto.
# 19-12-2026: «git pull --rebase» en bucle se quedaba atascado tras el primer conflicto (rebase a medias → los 5 reintentos fallaban)
# y la prueba de las 14:00 perdió su ronda. Ahora: los archivos de estado JSON se mezclan por estructura (json_merge.py), un rebase
# que no se puede hacer se deshace antes de reintentar, y si no se consigue sale con 1 (el flujo falla y avisa: nunca en silencio).
# Uso: scripts/dev/git_save.sh ["mensaje de error"] [intentos]
set -uo pipefail
MSG="${1:-No se guardó el cambio en main}"; N="${2:-5}"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GD="$(git rev-parse --git-dir)"
git config merge.json3.name "estado JSON por estructura"
git config merge.json3.driver "python3 '$DIR/json_merge.py' %O %A %B"
mkdir -p "$GD/info"
grep -qs "merge=json3" "$GD/info/attributes" || printf '%s\n' "_testlane.json merge=json3" "_produced.json merge=json3" "_performance.json merge=json3" >> "$GD/info/attributes"
for i in $(seq 1 "$N"); do
  if git pull -q --rebase origin main; then
    git push -q origin HEAD:main && exit 0
  else
    git rebase --abort 2>/dev/null || true   # sin esto el siguiente intento ni empieza («you have unmerged files»)
  fi
  [ "$i" = "$N" ] || sleep $((i * 7))
done
echo "::error::$MSG"
exit 1
