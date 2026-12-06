// Autor: Andrés Castellanos (C.I. 30.990.283)
// Helper de paginado, búsqueda (ILIKE) y orden (solo columnas permitidas) en SQL.
// Contrato: ?pagina=1&tamano=10&buscar=texto&orden=columna&dir=asc  →  { filas, total }
//
// Uso típico en src/modulos/<modulo>/consultas.js:
//
//   import { consultar } from '@/lib/db';
//   import { listar } from '@/lib/listado';
//
//   export function listarParadas(params) {
//     return listar(consultar, {
//       select: 'cod_terminal, nombre, modalidad, estado_disponibilidad',
//       from: 'parada',
//       columnasBuscar: ['cod_terminal', 'nombre', 'modalidad'],
//       columnasOrden: ['cod_terminal', 'nombre', 'modalidad', 'estado_disponibilidad'],
//       ordenDefecto: 'nombre',
//     }, params);
//   }
//
// Seguridad: el texto de `select`, `from` y las columnas lo escribe el módulo (código
// del equipo), nunca el usuario. Lo que viene del usuario (buscar, orden, dir, pagina,
// tamano) se valida o se pasa como parámetro ($1, $2...); jamás se concatena.

export const TAMANO_POR_DEFECTO = 10;
export const TAMANO_MAXIMO = 100;

function aEnteroPositivo(valor, porDefecto) {
  const n = Number.parseInt(valor, 10);
  return Number.isFinite(n) && n >= 1 ? n : porDefecto;
}

// Acepta un URLSearchParams (request.nextUrl.searchParams) o un objeto simple.
function leer(params, clave) {
  if (!params) return undefined;
  if (typeof params.get === 'function') return params.get(clave) ?? undefined;
  return params[clave];
}

// Escapa \ % y _ para que el texto buscado se tome literal dentro de un ILIKE.
function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Construye las dos consultas (filas y total) y sus valores, sin ejecutarlas.
 * Se separa de listar() para poder probarla sin base de datos.
 */
export function construirListado(config, params) {
  const {
    select,
    from,
    columnasBuscar = [],
    columnasOrden = [],
    ordenDefecto,
    filtros = [], // [{ sql: 'estado = ?', valor: 'Mérida' }] ("?" se reemplaza por $n)
  } = config;

  const pagina = aEnteroPositivo(leer(params, 'pagina'), 1);
  const tamano = Math.min(aEnteroPositivo(leer(params, 'tamano'), TAMANO_POR_DEFECTO), TAMANO_MAXIMO);
  const buscar = (leer(params, 'buscar') ?? '').toString().trim();

  const valores = [];
  const condiciones = [];

  // Filtros fijos que declara el módulo (por ejemplo, limitar a un estado)
  for (const filtro of filtros) {
    if ('valor' in filtro) {
      valores.push(filtro.valor);
      condiciones.push(filtro.sql.replace('?', `$${valores.length}`));
    } else {
      condiciones.push(filtro.sql); // filtro sin parámetro: 'f.nombre_ruta IS NOT NULL'
    }
  }

  // Búsqueda: ILIKE sobre las columnas de texto que declare el módulo
  if (buscar && columnasBuscar.length > 0) {
    valores.push(`%${escaparLike(buscar)}%`);
    const marcador = `$${valores.length}`;
    condiciones.push(
      '(' + columnasBuscar.map((c) => `${c}::text ILIKE ${marcador}`).join(' OR ') + ')'
    );
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

  // Orden: solo columnas declaradas; cualquier otra se ignora (evita inyección por ORDER BY)
  // columnasOrden: arreglo ['nombre'] o mapa { nombre: 't.nombre' } (nombre que ve el cliente -> SQL)
  const ordenPedido = leer(params, 'orden');
  const mapaOrden = Array.isArray(columnasOrden)
    ? Object.fromEntries(columnasOrden.map((c) => [c, c]))
    : columnasOrden;
  const columnaOrden = Object.hasOwn(mapaOrden, ordenPedido) ? mapaOrden[ordenPedido] : ordenDefecto;
  const direccion = String(leer(params, 'dir') ?? 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const orderBy = columnaOrden ? `ORDER BY ${columnaOrden} ${direccion}` : '';

  const textoTotal = `SELECT count(*)::int AS total FROM ${from} ${where}`;

  const valoresFilas = [...valores, tamano, (pagina - 1) * tamano];
  const textoFilas =
    `SELECT ${select} FROM ${from} ${where} ${orderBy} ` +
    `LIMIT $${valores.length + 1} OFFSET $${valores.length + 2}`;

  return { textoFilas, valoresFilas, textoTotal, valoresTotal: valores, pagina, tamano };
}

/**
 * Ejecuta el listado. `consultar(texto, valores)` debe devolver { rows }
 * (es la función de lib/db.js o cualquier equivalente).
 * Devuelve { filas, total } como pide el contrato de los listados.
 */
export async function listar(consultar, config, params) {
  const q = construirListado(config, params);
  const [resFilas, resTotal] = await Promise.all([
    consultar(q.textoFilas, q.valoresFilas),
    consultar(q.textoTotal, q.valoresTotal),
  ]);
  return { filas: resFilas.rows, total: resTotal.rows[0].total };
}
