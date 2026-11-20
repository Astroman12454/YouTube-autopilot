#!/usr/bin/env bash
# Pruebas con caché: cada bloque se salta si sus archivos no cambiaron desde su última pasada en verde.
# Uso: scripts/dev/test_cached.sh [--force] [--slow]
#   --force  repite todo aunque nada haya cambiado
#   --slow   añade la prueba de integración (mock completo, ~45 s)
# La huella incluye cambios sin commit (contenido de los archivos), no solo el commit.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
CACHE=.cache/claude-tests; mkdir -p "$CACHE"
FORCE=0; SLOW=0
for a in "$@"; do case $a in --force) FORCE=1;; --slow) SLOW=1;; *) echo "opción desconocida: $a"; exit 2;; esac; done

fingerprint() {   # huella del contenido de los archivos que afectan a un bloque
  git ls-files -co --exclude-standard -- "$@" | grep -v '__pycache__' | sort \
    | while IFS= read -r f; do [ -f "$f" ] && [ ! -L "$f" ] && sha1sum "$f"; done | sha1sum | cut -c1-16
}

run_block() {     # nombre, comando, rutas...
  local name=$1 cmd=$2; shift 2
  local fp; fp=$(fingerprint "$@")
  if [[ $FORCE == 0 && -f $CACHE/$name && $(cat "$CACHE/$name") == "$fp" ]]; then
    echo "[$name] sin cambios desde la última pasada verde ($fp): omitido"; return 0
  fi
  echo "[$name] ejecutando…"
  if bash -o pipefail -c "$cmd"; then echo "$fp" > "$CACHE/$name"; echo "[$name] OK"; else rm -f "$CACHE/$name"; echo "[$name] FALLÓ"; return 1; fi
}

PY="video_engine storyboards library"
run_block engine "python -m pytest -c video_engine/pytest.ini video_engine/tests -q -m 'not slow' 2>&1 | tail -n 15" $PY
run_block publisher "python -m pytest -q publisher 2>&1 | tail -n 8" publisher storyboards
if [[ -d video_engine/render3d/node_modules ]]; then
  run_block tsc "cd video_engine/render3d && npx tsc -p . 2>&1 | tail -n 20" video_engine/render3d/src video_engine/render3d/tsconfig.json video_engine/render3d/package.json
else
  echo "[tsc] omitido: falta node_modules (npm ci en video_engine/render3d)"
fi
if [[ $SLOW == 1 ]]; then
  run_block slow "python -m pytest -c video_engine/pytest.ini video_engine/tests -q -m slow 2>&1 | tail -n 8" $PY
fi
