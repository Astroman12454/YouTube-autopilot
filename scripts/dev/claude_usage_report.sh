#!/usr/bin/env bash
# Informe de consumo de Claude Code con ccusage (MIT, sin dependencias). Lee los registros locales
# (~/.claude/projects/*.jsonl); --offline: usa los precios incluidos en el paquete, sin red.
# OJO: "Cost (USD)" es una ESTIMACIÓN a precio de API. Con suscripción (Pro/Max) no se paga eso: lo que cuenta
# son los límites de uso de la suscripción, que estos registros no muestran.
# Uso: scripts/dev/claude_usage_report.sh [daily|session|monthly|blocks] [--json]
set -euo pipefail
CCUSAGE_VERSION=20.0.51   # versión fijada (revisada el 20/11/2026); actualizar a mano tras revisar el changelog
MODE=${1:-session}; shift || true
exec npx -y "ccusage@${CCUSAGE_VERSION}" "$MODE" --offline "$@"
