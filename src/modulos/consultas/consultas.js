// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: consultas. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
//
// CON-01 (V-03): ficha integral de hito  → fn_ficha_hito (07, paso 9)
// CON-02 (V-01): rutas por región y categoría → fn_rutas_por_region (07, paso 10)
// La lógica está en la base; aquí solo se validan los datos que llegan y se pagina el resultado.
import { ejecutar } from '@/lib/db';
import { noEncontrado, invalido, numero, texto } from '@/lib/api';
import { TAMANO_POR_DEFECTO, TAMANO_MAXIMO } from '@/lib/listado';

// =====================================================================
// CON-01: ficha integral de hito
// =====================================================================

/** Ficha completa del hito (?estado=&municipio=&parroquia=&hito=). 404 si no existe. */
export async function fichaHito(params) {
  const clave = [
    texto(params.get('estado'), 'Estado', { max: 100 }),
    texto(params.get('municipio'), 'Municipio', { max: 100 }),
    texto(params.get('parroquia'), 'Parroquia', { max: 100 }),
    texto(params.get('hito'), 'Hito', { max: 100 }),
  ];
  const { rows } = await ejecutar('SELECT fn_ficha_hito($1, $2, $3, $4) AS ficha', clave);
  if (!rows[0]?.ficha) throw noEncontrado('No existe un hito con ese nombre en esa parroquia');
  return rows[0].ficha;
}

// =====================================================================
// CON-02: rutas por región y categoría
// =====================================================================

// Columnas por las que se puede ordenar (nombre que manda TablaDatos → SQL). Cualquier otra se ignora.
const ORDEN = {
  nombre_ruta: 'nombre_ruta',
  nombre_estado: 'nombre_estado',
  nombre_municipio: 'nombre_municipio',
  tipo: 'tipo',
  categorias: 'categorias',
  duracion_estimada: 'duracion_estimada',
  mejor_hora_inicio: 'mejor_hora_inicio',
  nivel_dificultad: 'nivel_dificultad',
  pasos: 'pasos',
  guias: 'guias',
  calificacion: 'calificacion',
  seguridad: 'seguridad',
};
const ORDEN_DEFECTO = 'nombre_estado, nombre_municipio, nombre_ruta';
const COLUMNAS_BUSCAR = ['nombre_ruta', 'nombre_estado', 'nombre_municipio', 'categorias', 'guias'];

const vacio = (v) => (v === null || v === undefined || String(v).trim() === '' ? null : String(v).trim());

/** Los seis filtros de la consulta, en el orden de fn_rutas_por_region. */
function filtrosRutas(params) {
  let tipo = vacio(params.get('tipo'));
  if (tipo === 'dinamica') tipo = 'dinámica';
  if (tipo !== null && tipo !== 'fija' && tipo !== 'dinámica') {
    throw invalido('El tipo de ruta debe ser fija o dinámica');
  }
  return [
    texto(params.get('estado'), 'Estado', { opcional: true, max: 100 }),
    texto(params.get('municipio'), 'Municipio', { opcional: true, max: 100 }),
    texto(params.get('categoria'), 'Categoría', { opcional: true, max: 80 }),
    tipo,
    numero(vacio(params.get('dificultad')), 'Dificultad', { opcional: true, entero: true, min: 1, max: 5 }),
    numero(vacio(params.get('duracion_max')), 'Duración máxima', { opcional: true, entero: true, min: 1 }),
  ];
}

/**
 * Listado para TablaDatos: { filas, total }, con paginado, búsqueda y orden.
 * Los filtros van como parámetros de la función ($1..$6); la búsqueda, como $7 (ILIKE).
 */
export async function rutasPorRegion(params) {
  const valores = filtrosRutas(params);
  const desde = `fn_rutas_por_region($1::VARCHAR, $2::VARCHAR, $3::VARCHAR, $4::VARCHAR,
                                     $5::SMALLINT, $6::INTEGER) b`;

  let where = '';
  const buscar = (params.get('buscar') ?? '').trim();
  if (buscar) {
    valores.push(`%${buscar.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where = `WHERE (${COLUMNAS_BUSCAR.map((c) => `${c} ILIKE $7`).join(' OR ')})`;
  }

  const columna = Object.hasOwn(ORDEN, params.get('orden')) ? ORDEN[params.get('orden')] : null;
  const dir = String(params.get('dir') ?? 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  // Las rutas sin evaluaciones (promedio NULL) quedan siempre al final
  const orden = columna ? `${columna} ${dir} NULLS LAST, ${ORDEN_DEFECTO}` : ORDEN_DEFECTO;

  const pagina = Math.max(Number.parseInt(params.get('pagina'), 10) || 1, 1);
  const tamano = Math.min(Math.max(Number.parseInt(params.get('tamano'), 10) || TAMANO_POR_DEFECTO, 1), TAMANO_MAXIMO);
  const n = valores.length;

  const [filas, total] = await Promise.all([
    ejecutar(`SELECT * FROM ${desde} ${where} ORDER BY ${orden} LIMIT $${n + 1} OFFSET $${n + 2}`,
      [...valores, tamano, (pagina - 1) * tamano]),
    ejecutar(`SELECT count(*)::int AS total FROM ${desde} ${where}`, valores),
  ]);
  return { filas: filas.rows, total: total.rows[0].total };
}
