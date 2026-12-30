#!/usr/bin/env bash
# ffmpeg.sh pide | espera — FFmpeg en las máquinas de GitHub, sin parar lo demás (29-12-2026).
#   pide:   si está en la caché (~/ff, con sus librerías: el mismo de Ubuntu 24.04), se enlaza y listo; si no, se instala por detrás mientras se bajan los demás paquetes.
#   espera: antes de usarlo. Si se instaló, lo deja además en ~/ff para la caché.
# Instalarlo tardaba de 17 a 35 s en cada máquina, y con el servidor de Ubuntu lento, varios minutos: el 29-12 una unión se cayó por eso.
set -u; FF="$HOME/ff"; PID=/tmp/ffmpeg.pid; LOG=/tmp/ffmpeg.log
ok() { ffmpeg -hide_banner -version > /dev/null 2>&1 && ffprobe -hide_banner -version > /dev/null 2>&1; }
put() { sudo rm -f /var/lib/man-db/auto-update; sudo apt-get -o DPkg::Lock::Timeout=900 -o Acquire::Retries=4 update -q && sudo apt-get -o DPkg::Lock::Timeout=900 -o Acquire::Retries=4 install -y -q --no-install-recommends ffmpeg; }
save() {   # el programa y todas sus librerías menos las del sistema, para no volver a instalarlo
  [ -x "$FF/ffmpeg" ] && return 0; rm -rf "$FF"; mkdir -p "$FF/lib"
  for b in ffmpeg ffprobe; do
    cp "$(command -v $b)" "$FF/$b.bin"; ldd "$(command -v $b)" | awk '/=> \//{print $3}' | grep -Ev '/(libc|libm|libdl|librt|libpthread|libresolv|ld-linux[^/]*)\.so' | while read -r l; do cp -Ln "$l" "$FF/lib/" 2> /dev/null; done
    printf '#!/bin/sh\nLD_LIBRARY_PATH="%s/lib" exec "%s/%s.bin" "$@"\n' "$FF" "$FF" "$b" > "$FF/$b"; chmod +x "$FF/$b"
  done
  "$FF/ffmpeg" -hide_banner -version > /dev/null 2>&1 && "$FF/ffprobe" -hide_banner -version > /dev/null 2>&1 || rm -rf "$FF"
}
case "${1:-}" in
  pide)
    ok && exit 0
    if [ -x "$FF/ffmpeg" ]; then sudo ln -sf "$FF/ffmpeg" "$FF/ffprobe" /usr/local/bin/; ok && { echo "FFmpeg de la caché"; exit 0; }; sudo rm -f /usr/local/bin/ffmpeg /usr/local/bin/ffprobe; rm -rf "$FF"; fi
    (put > $LOG 2>&1) & echo $! > $PID; disown; exit 0;;
  espera)
    if ! ok && [ -f $PID ]; then for _ in $(seq 1200); do kill -0 "$(cat $PID)" 2> /dev/null || break; sleep 1; done; fi
    for go in 1 2 3; do ok && break; tail -3 $LOG 2> /dev/null; put || sleep 20; done
    ok && save; ok;;
  *) echo "ffmpeg.sh pide | espera"; exit 2;;
esac
