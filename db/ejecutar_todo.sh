#!/usr/bin/env bash
# Reconstruye la base desde cero: ejecuta todos los scripts de db/ en orden numérico.
# Uso (desde la raíz del proyecto): bash db/ejecutar_todo.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env.local ]; then
  set -a; source .env.local; set +a
fi
: "${DATABASE_URL:?Falta DATABASE_URL en .env.local}"

# Los scripts crean tablas y roles: van con el dueño de la base (postgres), no con app_rutas,
# que es el usuario de la app y no tiene permisos propios. Si DATABASE_URL_DUENO no está,
# se usa DATABASE_URL (sirve mientras la app también entre como postgres).
URL_SCRIPTS="${DATABASE_URL_DUENO:-$DATABASE_URL}"
if [[ "$URL_SCRIPTS" =~ ://app_rutas[.:@] ]]; then
  echo "DATABASE_URL usa app_rutas: agrega DATABASE_URL_DUENO (cadena con postgres) en .env.local." >&2
  exit 1
fi

for archivo in db/[0-9][0-9]_*.sql; do
  echo ">> Ejecutando $archivo"
  psql "$URL_SCRIPTS" -v ON_ERROR_STOP=1 -q -f "$archivo"
done
echo ">> Base de datos lista."
