#!/usr/bin/env bash
# Reconstruye la base desde cero: ejecuta todos los scripts de db/ en orden numérico.
# Uso (desde la raíz del proyecto): bash db/ejecutar_todo.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env.local ]; then
  set -a; source .env.local; set +a
fi
: "${DATABASE_URL:?Falta DATABASE_URL en .env.local}"

for archivo in db/[0-9][0-9]_*.sql; do
  echo ">> Ejecutando $archivo"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$archivo"
done
echo ">> Base de datos lista."
