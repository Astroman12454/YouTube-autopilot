#!/usr/bin/env bash
# Lanza el render de un episodio en Actions SOLO si las pruebas pasan con el código tal como está ahora (2-12-2026:
# el render del Ralston falló por un cambio en el backlog hecho después de la última pasada de pruebas).
# Uso: scripts/dev/launch_render.sh episodes/<id>.json
set -euo pipefail
ep="$1"
python3 -m pytest cutaway/tests -q -x 2>&1 | tail -3
# Hoja de planos revisada y aprobada para ESTA versión del episodio y de los gráficos (norma de Luis, 2-12-2026)
python3 -m cutaway.engine.shotsheet "$ep" --check || { echo "Revisa la hoja de planos (python -m cutaway.engine.shotsheet $ep) y apruébala"; exit 1; }
# Chequeo previo obligatorio (2-12-2026): vista previa + vídeo proxy del episodio entero + el MISMO control de movimiento
# que el QA de Actions. Si algo fallaría allí, no se lanza.
REMOTION_BROWSER_EXECUTABLE="${REMOTION_BROWSER_EXECUTABLE:-/usr/bin/google-chrome}" python3 -m cutaway.engine.preflight "$ep" || { echo "Preflight NO superado: no se lanza el render"; exit 1; }
git diff --quiet && git diff --cached --quiet || { echo "Hay cambios sin commit: súbelos antes de renderizar"; exit 1; }
# 20-12-2026: con varias sesiones subiendo mejoras del motor a la vez, main se movía entre la aprobación de la hoja de planos y el render
# y el render se caía en «Hoja de planos aprobada para esta versión». El commit revisado se guarda también en la rama prod/<id> y el
# render usa ESE commit (aunque main ya vaya por delante); a main se sube si se puede, sin tumbar el lanzamiento.
EPID=$(basename "$ep" .json)
git push -q -f origin "HEAD:refs/heads/prod/$EPID"
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main 2>/dev/null || echo x)" ] || git push -q origin HEAD:main || echo "main va por delante: el render usa prod/$EPID ($(git rev-parse --short HEAD)); sube el episodio a main con pull --rebase después"
# Repo y flujo según el canal: Mayday Atlas (cutaway-render.yml) u otro canal con el motor común en motor/ (motor-render.yml)
REPO=$(git remote get-url origin | sed -E 's#(https://|git@)github.com[:/]##; s#\.git$##; s#^.*/git/##')
WF=cutaway-render.yml; [ -f MOTOR_VERSION ] && WF=motor-render.yml
# 14-12-2026: con --slot HH:MM la producción sigue sola en GitHub (auto-produce.yml): el mismo render, QA, Buffer y aviso
SLOT=""; [ "${2:-}" = "--slot" ] && SLOT="${3:?falta la hora: --slot HH:MM}"
AP=auto-produce.yml; [ -f MOTOR_VERSION ] && AP=motor-auto-produce.yml
if [ -n "$SLOT" ]; then
  gh api -X POST "repos/$REPO/actions/workflows/$AP/dispatches" -f ref=main -f "inputs[episode]=$ep" -f "inputs[slot]=$SLOT" -f "inputs[sha]=$(git rev-parse HEAD)"
  sleep 5; gh run list -R "$REPO" -w "$AP" -L 1 --json databaseId,status,url; exit 0
fi
gh api -X POST "repos/$REPO/actions/workflows/$WF/dispatches" -f ref=main -f "inputs[episode]=$ep"
sleep 5; gh run list -R "$REPO" -w "$WF" -L 1 --json databaseId,status
