// Autor: Andrés Castellanos (C.I. 30.990.283)
// Módulo: rutas. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
// Cubre CRUD-06 (rutas fijas y dinámicas), CON-03, CON-06, CON-08, FVA-01, REP-01 y REP-03.
//
// Reglas que aplica la base (06_logica_andres.sql): pasos sin huecos (78), primer paso = hito del origen (80),
// hitos con acceso a la red vial (81), ruta fija o dinámica (85), mínimo 2 pasos (86), mínimos de dinámica (87).
// Por eso una ruta se crea y se modifica siempre dentro de una transacción.
import { consultar, transaccion } from '@/lib/pg';
import { listar } from '@/lib/listado';
import { ErrorApi, invalido, noEncontrado, texto, numero, hora, lista } from '@/lib/api';

const LEER = (params, k) => (params?.get ? params.get(k) : params?.[k]);

// ============================== LISTADO ==============================

const MISMA_RUTA = `(f.nombre_estado, f.nombre_municipio, f.nombre_ruta) = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)`;

export function listarRutas(params) {
  const filtros = [];
  const tipo = LEER(params, 'tipo');
  if (tipo === 'fija') filtros.push({ sql: 'f.nombre_ruta IS NOT NULL' });
  if (tipo === 'dinamica') filtros.push({ sql: 'f.nombre_ruta IS NULL' });
  if (LEER(params, 'estado')) filtros.push({ sql: 'r.nombre_estado = ?', valor: LEER(params, 'estado') });
  if (LEER(params, 'municipio')) filtros.push({ sql: 'r.nombre_municipio = ?', valor: LEER(params, 'municipio') });
  if (LEER(params, 'categoria')) {
    filtros.push({
      sql: `EXISTS (SELECT 1 FROM clasifica_ruta cr WHERE cr.nombre_categoria = ?
                      AND (cr.nombre_estado, cr.nombre_municipio, cr.nombre_ruta)
                        = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta))`,
      valor: LEER(params, 'categoria'),
    });
  }
  return listar(consultar, {
    select: `r.nombre_estado, r.nombre_municipio, r.nombre_ruta, r.duracion_estimada,
             to_char(r.mejor_hora_inicio, 'HH24:MI') AS mejor_hora_inicio, r.nivel_dificultad,
             CASE WHEN f.nombre_ruta IS NOT NULL THEN 'fija' ELSE 'dinámica' END AS tipo,
             (SELECT count(*) FROM paso_ruta p WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta))::int AS pasos,
             (SELECT string_agg(cr.nombre_categoria, ', ' ORDER BY cr.nombre_categoria) FROM clasifica_ruta cr
               WHERE (cr.nombre_estado, cr.nombre_municipio, cr.nombre_ruta)
                   = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)) AS categorias`,
    from: `ruta r LEFT JOIN fija f ON ${MISMA_RUTA}`,
    filtros,
    columnasBuscar: ['r.nombre_ruta', 'r.nombre_estado', 'r.nombre_municipio'],
    columnasOrden: { nombre_ruta: 'r.nombre_ruta', nombre_estado: 'r.nombre_estado', nombre_municipio: 'r.nombre_municipio',
      duracion_estimada: 'r.duracion_estimada', mejor_hora_inicio: 'r.mejor_hora_inicio',
      nivel_dificultad: 'r.nivel_dificultad', tipo: 'tipo', pasos: 'pasos' },
    ordenDefecto: 'r.nombre_estado, r.nombre_municipio, r.nombre_ruta',
  }, params);
}

// ============================== DETALLE ==============================

function claveRuta(k) {
  return [
    texto(k?.nombre_estado, 'estado', { max: 100 }),
    texto(k?.nombre_municipio, 'municipio', { max: 100 }),
    texto(k?.nombre_ruta, 'nombre de la ruta', { max: 150 }),
  ];
}

export async function obtenerRuta(k) {
  const clave = claveRuta(k);
  const { rows } = await consultar(
    `SELECT r.nombre_estado, r.nombre_municipio, r.nombre_ruta, r.duracion_estimada,
            to_char(r.mejor_hora_inicio, 'HH24:MI') AS mejor_hora_inicio, r.nivel_dificultad,
            CASE WHEN f.nombre_ruta IS NOT NULL THEN 'fija' ELSE 'dinámica' END AS tipo
       FROM ruta r LEFT JOIN fija f ON ${MISMA_RUTA}
      WHERE (r.nombre_estado, r.nombre_municipio, r.nombre_ruta) = ($1, $2, $3)`, clave);
  if (!rows[0]) throw noEncontrado('La ruta no existe');
  const ruta = rows[0];

  const [pasos, categorias, guias, resumen, prefs] = await Promise.all([
    consultar(
      `SELECT p.orden, CASE WHEN p.nombre_hito IS NOT NULL THEN 'hito' ELSE 'parada' END AS tipo,
              COALESCE(p.nombre_hito, pa.nombre) AS nombre, p.parroquia_hito, h.estado_operativo, h.libre_acceso,
              p.estado_hito, p.municipio_hito, p.cod_parada, pa.modalidad, pa.tarifa_basica, pa.nivel_accesibilidad
         FROM paso_ruta p
         LEFT JOIN hito h ON (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito)
                           = (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
         LEFT JOIN parada pa ON pa.cod_terminal = p.cod_parada
        WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta) = ($1, $2, $3) ORDER BY p.orden`, clave),
    consultar(
      `SELECT nombre_categoria FROM clasifica_ruta
        WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3) ORDER BY 1`, clave),
    consultar(
      `SELECT g.num_rtn, g.cod_licencia, g.nombres, g.apellidos FROM adscrito a
         JOIN guia g ON g.num_rtn = a.num_rtn AND g.cod_licencia = a.cod_licencia
        WHERE (a.nombre_estado, a.nombre_municipio, a.nombre_ruta) = ($1, $2, $3) ORDER BY g.apellidos`, clave),
    // Promedios y creador: recorrido y visitante son datos personales que guía, comercio e
    // institución no pueden leer; la función los resume con los permisos del dueño (07, paso 14).
    consultar(
      `SELECT evaluaciones, calificacion_promedio, seguridad_promedio, creador
         FROM fn_resumen_ruta($1, $2, $3)`, clave),
    consultar(
      `SELECT preferencia_transporte FROM preferencia_transporte_dinamica
        WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3) ORDER BY 1`, clave),
  ]);
  return {
    ...ruta,
    pasos: pasos.rows,
    categorias: categorias.rows.map((c) => c.nombre_categoria),
    guias: guias.rows,
    ...resumen.rows[0],
    preferencias: prefs.rows.map((p) => p.preferencia_transporte),
  };
}

// ============================== CREAR / EDITAR / ELIMINAR ==============================

// pasos: [{ hito: { nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito } } | { parada: 'COD' }]
function validarPasos(d) {
  const pasos = lista(d.pasos, 'pasos del itinerario', { minimo: 2 });
  const normalizados = pasos.map((p, i) => {
    if (p.hito) {
      return { hito: ['nombre_estado', 'nombre_municipio', 'nombre_parroquia', 'nombre_hito']
        .map((c) => texto(p.hito[c], `paso ${i + 1}: ${c}`, { max: 150 })), parada: null };
    }
    if (p.parada) return { hito: null, parada: texto(p.parada, `paso ${i + 1}: parada`, { max: 20 }) };
    throw invalido(`El paso ${i + 1} debe ser un hito o una parada`);
  });
  if (!normalizados[0].hito) throw invalido('El primer paso de la ruta debe ser un hito');
  return normalizados;
}

async function insertarPasos(q, clave, pasos) {
  let orden = 0;
  for (const p of pasos) {
    orden += 1;
    await q(
      `INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito,
                              parroquia_hito, nombre_hito, cod_parada)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [...clave, orden, ...(p.hito ?? [null, null, null, null]), p.parada]);
  }
}

async function guardarCategorias(q, clave, categorias, { nueva = false } = {}) {
  const limpias = [...new Set(categorias.map((x) => String(x).trim()).filter(Boolean))];
  try {
    if (!nueva) {
      const { rows } = await q(
        'SELECT nombre_categoria FROM clasifica_ruta WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3) ORDER BY 1',
        clave,
      );
      const actuales = rows.map((r) => r.nombre_categoria);
      const nuevasOrd = [...limpias].sort();
      if (actuales.length === nuevasOrd.length && actuales.every((c, i) => c === nuevasOrd[i])) return;
      await q('DELETE FROM clasifica_ruta WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)', clave);
    }
    for (const c of limpias) {
      await q('INSERT INTO clasifica_ruta (nombre_estado, nombre_municipio, nombre_ruta, nombre_categoria) VALUES ($1, $2, $3, $4)', [...clave, c]);
    }
  } catch (e) {
    if (e?.code === '42501') {
      throw new ErrorApi(
        'El rol visitante no tiene permiso en la base de datos para guardar categorías (falta clasifica_ruta en 08_seguridad_hector.sql). Puedes guardarla sin marcar categorías.',
        403,
      );
    }
    throw e;
  }
}

function camposRuta(d) {
  return [
    numero(d.duracion_estimada, 'duración estimada (minutos)', { entero: true, min: 1 }),
    hora(d.mejor_hora_inicio, 'mejor hora de inicio'),
    numero(d.nivel_dificultad, 'nivel de dificultad', { entero: true, min: 1, max: 5 }),
  ];
}

export function crearRuta(d) {
  const nombre = texto(d.nombre_ruta, 'nombre de la ruta', { max: 150 });
  const tipo = d.tipo === 'dinamica' ? 'dinamica' : 'fija';
  const pasos = validarPasos(d);
  const [duracion, horaInicio, dificultad] = camposRuta(d);
  const estado = d.nombre_estado || pasos[0].hito[0];
  const municipio = d.nombre_municipio || pasos[0].hito[1];
  const clave = [estado, municipio, nombre];
  const prefs = tipo === 'dinamica' ? lista(d.preferencias, 'preferencias de transporte', { minimo: 1 }) : [];
  if (tipo === 'dinamica') {
    texto(d.creador?.tipo_documento, 'tipo de documento del creador');
    texto(d.creador?.num_documento, 'número de documento del creador');
  }
  return transaccion(async (q) => {
    await q(
      `INSERT INTO ruta (nombre_estado, nombre_municipio, nombre_ruta, duracion_estimada, mejor_hora_inicio, nivel_dificultad)
       VALUES ($1, $2, $3, $4, $5, $6)`, [...clave, duracion, horaInicio, dificultad]);
    if (tipo === 'fija') {
      await q('INSERT INTO fija (nombre_estado, nombre_municipio, nombre_ruta) VALUES ($1, $2, $3)', clave);
    } else {
      await q('INSERT INTO dinamica (nombre_estado, nombre_municipio, nombre_ruta, tipo_doc_creador, num_doc_creador) VALUES ($1, $2, $3, $4, $5)',
        [...clave, d.creador.tipo_documento, d.creador.num_documento]);
      for (const p of new Set(prefs)) {
        await q('INSERT INTO preferencia_transporte_dinamica (nombre_estado, nombre_municipio, nombre_ruta, preferencia_transporte) VALUES ($1, $2, $3, $4)', [...clave, p]);
      }
    }
    await guardarCategorias(q, clave, lista(d.categorias, 'categorías'), { nueva: true });
    await insertarPasos(q, clave, pasos);
    return { nombre_estado: estado, nombre_municipio: municipio, nombre_ruta: nombre };
  });
}

// El nombre y el origen forman la clave y no se cambian. Si se envían "pasos", se reemplaza todo el itinerario.
export function actualizarRuta(k, d) {
  const clave = claveRuta(k);
  const [duracion, horaInicio, dificultad] = camposRuta(d);
  const pasos = d.pasos ? validarPasos(d) : null;
  return transaccion(async (q) => {
    const { rowCount } = await q(
      `UPDATE ruta SET duracion_estimada = $4, mejor_hora_inicio = $5, nivel_dificultad = $6
        WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)`, [...clave, duracion, horaInicio, dificultad]);
    if (!rowCount) throw noEncontrado('La ruta no existe');
    if (Array.isArray(d.categorias)) await guardarCategorias(q, clave, d.categorias);
    if (Array.isArray(d.preferencias)) {
      const { rowCount: esDinamica } = await q('SELECT 1 FROM dinamica WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)', clave);
      if (esDinamica) {
        const prefs = lista(d.preferencias, 'preferencias de transporte', { minimo: 1 });
        await q('DELETE FROM preferencia_transporte_dinamica WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)', clave);
        for (const p of new Set(prefs)) {
          await q('INSERT INTO preferencia_transporte_dinamica (nombre_estado, nombre_municipio, nombre_ruta, preferencia_transporte) VALUES ($1, $2, $3, $4)', [...clave, p]);
        }
      }
    }
    if (pasos) {
      // el trigger de "pasos sin huecos" impide borrar un paso que tiene siguiente; se avisa que es un reemplazo completo
      await q("SELECT set_config('rutas.reordenando', 'on', true)");
      await q('DELETE FROM paso_ruta WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)', clave);
      await insertarPasos(q, clave, pasos);
      await q("SELECT set_config('rutas.reordenando', 'off', true)");
    }
    return { nombre_estado: clave[0], nombre_municipio: clave[1], nombre_ruta: clave[2] };
  });
}

// Se elimina la ruta con sus pasos, categorías y tipo. Si un guía, un recorrido o una experiencia la usan,
// la base lo impide (409).
export function eliminarRuta(k) {
  const clave = claveRuta(k);
  return transaccion(async (q) => {
    const { rowCount } = await q('DELETE FROM ruta WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)', clave);
    if (!rowCount) throw noEncontrado('La ruta no existe');
    return { eliminado: true };
  });
}

// ============================== CONSULTAS Y VALOR AGREGADO ==============================

// REQ-CON-03
export async function serviciosEnRuta(k, categoria, modo) {
  const clave = claveRuta(k);
  const { rows } = await consultar(
    'SELECT * FROM fn_servicios_en_ruta($1, $2, $3, $4, $5)',
    [...clave, categoria || null, modo || 'a pie']);
  return rows;
}

// REQ-CON-06
export async function paradasEnRuta(k) {
  const { rows } = await consultar('SELECT * FROM fn_paradas_en_ruta($1, $2, $3)', claveRuta(k));
  return rows;
}

// REQ-FVA-01
export async function agendaCultural(k, fecha) {
  const f = texto(fecha, 'fecha', { max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) throw invalido('La fecha debe tener formato AAAA-MM-DD');
  const { rows } = await consultar('SELECT * FROM fn_agenda_cultural($1, $2, $3, $4)', [...claveRuta(k), f]);
  return rows;
}

// REQ-CON-08
export async function recomendarRutas(d) {
  const minutos = numero(d.minutos, 'tiempo disponible (minutos)', { entero: true, min: 1 });
  const horaInicio = hora(d.hora, 'hora de inicio');
  const fecha = d.fecha || new Date().toISOString().slice(0, 10);
  const categorias = Array.isArray(d.categorias) ? d.categorias : [];
  const { rows } = await consultar(
    'SELECT * FROM fn_recomendar_rutas($1, $2::varchar[], $3, $4, $5, $6)',
    [minutos, categorias, horaInicio, fecha, d.tipo_documento || null, d.num_documento || null]);
  return rows;
}

// ============================== LISTAS PARA FORMULARIOS ==============================

export async function opciones(tipo) {
  const consultas = {
    // solo hitos con acceso a la red vial: la base exige que todo hito de una ruta tenga uno (restricción 81)
    hitos: `SELECT h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito
              FROM hito h WHERE EXISTS (SELECT 1 FROM accede_por a WHERE (a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito)
                                      = (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito))
              ORDER BY 1, 2, 3, 4`,
    hitos_todos: 'SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito FROM hito ORDER BY 1, 2, 3, 4',
    paradas: 'SELECT cod_terminal, nombre, modalidad FROM parada ORDER BY nombre',
    categorias: 'SELECT nombre_categoria FROM categoria ORDER BY 1',
    territorio: 'SELECT nombre_estado, nombre_municipio FROM municipio ORDER BY 1, 2',
  };
  if (!consultas[tipo]) throw noEncontrado('Lista desconocida');
  return (await consultar(consultas[tipo])).rows;
}

// ============================== REPORTES ==============================

// REQ-REP-01. Los tramos no tienen delimitación territorial: el filtro por territorio solo recorta los hitos.
export function reporteInfraestructura(params) {
  const filtros = [];
  for (const [campo, columna] of [['estado', 'nombre_estado'], ['municipio', 'nombre_municipio'], ['parroquia', 'nombre_parroquia']]) {
    if (LEER(params, campo)) filtros.push({ sql: `(${columna} = ? OR tipo_elemento = 'tramo')`, valor: LEER(params, campo) });
  }
  if (LEER(params, 'severidad')) filtros.push({ sql: 'severidad = ?', valor: LEER(params, 'severidad') });
  if (LEER(params, 'tipo')) filtros.push({ sql: 'tipo_elemento = ?', valor: LEER(params, 'tipo') });
  return listar(consultar, {
    select: '*',
    from: 'vw_reporte_infraestructura',
    filtros,
    columnasBuscar: ['elemento', 'nombre_estado', 'nombre_municipio', 'reportante'],
    columnasOrden: ['tipo_elemento', 'nombre_estado', 'nombre_municipio', 'elemento', 'severidad',
      'fecha_deteccion', 'fecha_estimada_vigente', 'cantidad_prorrogas', 'rutas_afectadas'],
    ordenDefecto: "CASE severidad WHEN 'crítico' THEN 1 WHEN 'medio' THEN 2 WHEN 'bajo' THEN 3 ELSE 4 END, fecha_deteccion",
  }, params);
}

// REQ-REP-03
export async function reporteRendimientoComercial(params) {
  const filtros = [];
  if (LEER(params, 'rif')) filtros.push({ sql: 'rif = ?', valor: LEER(params, 'rif') });
  if (LEER(params, 'tipo')) filtros.push({ sql: 'tipo = ?', valor: LEER(params, 'tipo') });
  const config = {
    select: '*',
    from: 'vw_reporte_rendimiento_comercial',
    filtros,
    columnasBuscar: ['razon_social', 'rif', 'concepto'],
    columnasOrden: ['razon_social', 'tipo', 'concepto', 'credenciales_emitidas', 'canjeadas', 'canceladas',
      'vencidas', 'beneficiarios_atendidos', 'monto_recaudado'],
    ordenDefecto: 'razon_social, tipo, concepto',
  };
  const datos = await listar(consultar, config, params);
  // totales de todo el filtro (no solo de la página)
  const donde = filtros.map((f, i) => f.sql.replace('?', `$${i + 1}`)).join(' AND ');
  const { rows } = await consultar(
    `SELECT COALESCE(sum(credenciales_emitidas), 0)::int AS emitidas, COALESCE(sum(canjeadas), 0)::int AS canjeadas,
            COALESCE(sum(canceladas), 0)::int AS canceladas, COALESCE(sum(vencidas), 0)::int AS vencidas,
            COALESCE(sum(beneficiarios_atendidos), 0)::int AS beneficiarios, COALESCE(sum(monto_recaudado), 0) AS monto
       FROM vw_reporte_rendimiento_comercial ${donde ? `WHERE ${donde}` : ''}`,
    filtros.map((f) => f.valor));
  return { ...datos, totales: rows[0] };
}
