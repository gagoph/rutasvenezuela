// Autor: Andrés Castellanos (C.I. 30.990.283)
// Módulo: vialidad. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
// Cubre CRUD-02 (red de vías: vías, tramos y nodos) y CRUD-07 (paradas de transporte).
//
// Las reglas del negocio viven en la base (02_creacion_andres.sql y 06_logica_andres.sql):
// aquí solo se arman las transacciones que esas reglas exigen, por ejemplo:
//  - una vía se crea junto con su primer tramo (restricción 88);
//  - un nodo se crea junto con el tramo que lo usa (restricción 82);
//  - un tramo se crea con al menos un modo permitido (restricción 87).
import { consultar, transaccion } from '@/lib/pg';
import { listar } from '@/lib/listado';
import { invalido, noEncontrado, texto, numero, hora, lista } from '@/lib/api';

// ============================== NODOS ==============================

export function listarNodos(params) {
  return listar(consultar, {
    select: `cod_nodo, latitud, longitud, elevacion,
             (SELECT count(*) FROM tramo t WHERE t.cod_nodo_inicio = nodo.cod_nodo
                                              OR t.cod_nodo_fin = nodo.cod_nodo)::int AS tramos`,
    from: 'nodo',
    columnasBuscar: ['cod_nodo', 'latitud', 'longitud'],
    columnasOrden: ['cod_nodo', 'latitud', 'longitud', 'elevacion', 'tramos'],
    ordenDefecto: 'cod_nodo',
  }, params);
}

export async function obtenerNodo(cod) {
  const { rows } = await consultar('SELECT * FROM nodo WHERE cod_nodo = $1', [numero(cod, 'cod_nodo', { entero: true })]);
  if (!rows[0]) throw noEncontrado('El nodo no existe');
  return rows[0];
}

function datosNodo(d) {
  return [
    numero(d.latitud, 'latitud', { min: -90, max: 90 }),
    numero(d.longitud, 'longitud', { min: -180, max: 180 }),
    numero(d.elevacion, 'elevación'),
  ];
}

export async function actualizarNodo(cod, d) {
  const { rowCount } = await consultar(
    'UPDATE nodo SET latitud = $2, longitud = $3, elevacion = $4 WHERE cod_nodo = $1',
    [numero(cod, 'cod_nodo', { entero: true }), ...datosNodo(d)]);
  if (!rowCount) throw noEncontrado('El nodo no existe');
  return obtenerNodo(cod);
}

export async function eliminarNodo(cod) {
  const { rowCount } = await consultar('DELETE FROM nodo WHERE cod_nodo = $1', [numero(cod, 'cod_nodo', { entero: true })]);
  if (!rowCount) throw noEncontrado('El nodo no existe');
  return { eliminado: true };
}

export async function opcionesNodos() {
  const { rows } = await consultar('SELECT cod_nodo, latitud, longitud, elevacion FROM nodo ORDER BY cod_nodo');
  return rows;
}

// Un nodo que se queda sin tramos viola la restricción 82: se borra en la misma transacción.
async function limpiarNodosHuerfanos(q, codigos) {
  const unicos = [...new Set(codigos.filter((c) => c != null))];
  if (unicos.length === 0) return;
  await q(
    `DELETE FROM nodo n WHERE n.cod_nodo = ANY($1::int[])
        AND NOT EXISTS (SELECT 1 FROM tramo t WHERE t.cod_nodo_inicio = n.cod_nodo OR t.cod_nodo_fin = n.cod_nodo)`,
    [unicos]);
}

// "nodo" puede ser { cod_nodo } (uno existente) o { latitud, longitud, elevacion } (uno nuevo)
async function resolverNodo(q, nodo, etiqueta) {
  if (!nodo) throw invalido(`Indique el nodo ${etiqueta}`);
  if (nodo.cod_nodo !== undefined && nodo.cod_nodo !== null && nodo.cod_nodo !== '') {
    const cod = numero(nodo.cod_nodo, `nodo ${etiqueta}`, { entero: true });
    const { rowCount } = await q('SELECT 1 FROM nodo WHERE cod_nodo = $1', [cod]);
    if (!rowCount) throw invalido(`El nodo ${etiqueta} (${cod}) no existe`);
    return cod;
  }
  const { rows } = await q(
    'INSERT INTO nodo (latitud, longitud, elevacion) VALUES ($1, $2, $3) RETURNING cod_nodo', datosNodo(nodo));
  return rows[0].cod_nodo;
}

// ============================== TRAMOS ==============================

const BASE_TRAMOS = `tramo t
  JOIN via v ON v.cod_via = t.cod_via
  JOIN vw_desnivel_tramo d ON d.cod_via = t.cod_via AND d.num_tramo = t.num_tramo`;

export function listarTramos(params) {
  const filtros = [];
  const via = params?.get ? params.get('cod_via') : params?.cod_via;
  if (via) filtros.push({ sql: 't.cod_via = ?', valor: numero(via, 'cod_via', { entero: true }) });
  return listar(consultar, {
    select: `t.cod_via, v.nombre AS via_nombre, t.num_tramo, t.estructura, t.condicion_terreno,
             t.longitud, t.estado, d.desnivel,
             (SELECT string_agg(m.modo_permitido, ', ' ORDER BY m.modo_permitido)
                FROM modo_permitido_tramo m WHERE m.cod_via = t.cod_via AND m.num_tramo = t.num_tramo) AS modos`,
    from: BASE_TRAMOS,
    filtros,
    columnasBuscar: ['v.nombre', 't.condicion_terreno', 't.estructura', 't.estado', 't.cod_via'],
    columnasOrden: { cod_via: 't.cod_via', via_nombre: 'v.nombre', num_tramo: 't.num_tramo',
      estructura: 't.estructura', condicion_terreno: 't.condicion_terreno', longitud: 't.longitud',
      estado: 't.estado', desnivel: 'd.desnivel' },
    ordenDefecto: 't.cod_via, t.num_tramo',
  }, params);
}

export async function obtenerTramo(via, num) {
  const { rows } = await consultar(
    `SELECT t.*, v.nombre AS via_nombre, d.desnivel,
            ni.latitud AS lat_inicio, ni.longitud AS lon_inicio, ni.elevacion AS elev_inicio,
            nf.latitud AS lat_fin, nf.longitud AS lon_fin, nf.elevacion AS elev_fin,
            COALESCE((SELECT array_agg(m.modo_permitido ORDER BY m.modo_permitido) FROM modo_permitido_tramo m
                       WHERE m.cod_via = t.cod_via AND m.num_tramo = t.num_tramo), '{}') AS modos
       FROM ${BASE_TRAMOS}
       JOIN nodo ni ON ni.cod_nodo = t.cod_nodo_inicio JOIN nodo nf ON nf.cod_nodo = t.cod_nodo_fin
      WHERE t.cod_via = $1 AND t.num_tramo = $2`,
    [numero(via, 'cod_via', { entero: true }), numero(num, 'num_tramo', { entero: true })]);
  if (!rows[0]) throw noEncontrado('El tramo no existe');
  return rows[0];
}

function datosTramo(d) {
  return {
    estructura: texto(d.estructura, 'estructura'),
    condicion: texto(d.condicion_terreno, 'condición de terreno', { max: 100 }),
    longitud: numero(d.longitud, 'longitud', { min: 0.01 }),
    estado: texto(d.estado ?? 'habilitado', 'estado'),
    modos: [...new Set(lista(d.modos, 'modos de recorrido permitidos', { minimo: 1 }))],
  };
}

async function insertarTramo(q, codVia, d) {
  const t = datosTramo(d);
  const inicio = await resolverNodo(q, d.nodo_inicio, 'inicial');
  const fin = await resolverNodo(q, d.nodo_fin, 'final');
  // num_tramo se omite: el trigger trg_tramo_correlativo asigna el siguiente de la vía
  const { rows } = await q(
    `INSERT INTO tramo (cod_via, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING num_tramo`,
    [codVia, t.estructura, t.condicion, t.longitud, t.estado, inicio, fin]);
  const num = rows[0].num_tramo;
  for (const modo of t.modos) {
    await q('INSERT INTO modo_permitido_tramo (cod_via, num_tramo, modo_permitido) VALUES ($1, $2, $3)', [codVia, num, modo]);
  }
  return num;
}

export function crearTramo(d) {
  const codVia = numero(d.cod_via, 'cod_via', { entero: true });
  return transaccion(async (q) => {
    const { rowCount } = await q('SELECT 1 FROM via WHERE cod_via = $1', [codVia]);
    if (!rowCount) throw noEncontrado('La vía no existe');
    return { cod_via: codVia, num_tramo: await insertarTramo(q, codVia, d) };
  });
}

export function actualizarTramo(via, num, d) {
  const codVia = numero(via, 'cod_via', { entero: true });
  const numTramo = numero(num, 'num_tramo', { entero: true });
  return transaccion(async (q) => {
    const { rows: previo } = await q(
      'SELECT cod_nodo_inicio, cod_nodo_fin FROM tramo WHERE cod_via = $1 AND num_tramo = $2', [codVia, numTramo]);
    if (!previo[0]) throw noEncontrado('El tramo no existe');
    const t = datosTramo(d);
    const inicio = await resolverNodo(q, d.nodo_inicio, 'inicial');
    const fin = await resolverNodo(q, d.nodo_fin, 'final');
    await q(
      `UPDATE tramo SET estructura = $3, condicion_terreno = $4, longitud = $5, estado = $6,
                        cod_nodo_inicio = $7, cod_nodo_fin = $8
        WHERE cod_via = $1 AND num_tramo = $2`,
      [codVia, numTramo, t.estructura, t.condicion, t.longitud, t.estado, inicio, fin]);
    await q('DELETE FROM modo_permitido_tramo WHERE cod_via = $1 AND num_tramo = $2', [codVia, numTramo]);
    for (const modo of t.modos) {
      await q('INSERT INTO modo_permitido_tramo (cod_via, num_tramo, modo_permitido) VALUES ($1, $2, $3)', [codVia, numTramo, modo]);
    }
    await limpiarNodosHuerfanos(q, [previo[0].cod_nodo_inicio, previo[0].cod_nodo_fin]);
    return { cod_via: codVia, num_tramo: numTramo };
  });
}

export function eliminarTramo(via, num) {
  const codVia = numero(via, 'cod_via', { entero: true });
  const numTramo = numero(num, 'num_tramo', { entero: true });
  return transaccion(async (q) => {
    const { rows } = await q(
      'SELECT cod_nodo_inicio, cod_nodo_fin FROM tramo WHERE cod_via = $1 AND num_tramo = $2', [codVia, numTramo]);
    if (!rows[0]) throw noEncontrado('El tramo no existe');
    await q('DELETE FROM modo_permitido_tramo WHERE cod_via = $1 AND num_tramo = $2', [codVia, numTramo]);
    await q('DELETE FROM tramo WHERE cod_via = $1 AND num_tramo = $2', [codVia, numTramo]);
    await limpiarNodosHuerfanos(q, [rows[0].cod_nodo_inicio, rows[0].cod_nodo_fin]);
    return { eliminado: true };
  });
}

export async function opcionesVias() {
  const { rows } = await consultar('SELECT cod_via, nombre, tipo_via FROM via ORDER BY cod_via');
  return rows;
}

export async function opcionesTramos() {
  const { rows } = await consultar(
    `SELECT t.cod_via, t.num_tramo, t.longitud, v.nombre AS via_nombre, t.estado
       FROM tramo t JOIN via v ON v.cod_via = t.cod_via ORDER BY t.cod_via, t.num_tramo`);
  return rows;
}

// ============================== VÍAS ==============================

export function listarVias(params) {
  return listar(consultar, {
    select: `cod_via, nombre, tipo_via,
             (SELECT count(*) FROM tramo t WHERE t.cod_via = via.cod_via)::int AS tramos`,
    from: 'via',
    columnasBuscar: ['nombre', 'tipo_via', 'cod_via'],
    columnasOrden: ['cod_via', 'nombre', 'tipo_via', 'tramos'],
    ordenDefecto: 'cod_via',
  }, params);
}

export async function obtenerVia(cod) {
  const codVia = numero(cod, 'cod_via', { entero: true });
  const { rows } = await consultar('SELECT cod_via, nombre, tipo_via FROM via WHERE cod_via = $1', [codVia]);
  if (!rows[0]) throw noEncontrado('La vía no existe');
  const tramos = await consultar(
    `SELECT t.num_tramo, t.estructura, t.longitud, t.estado FROM tramo t WHERE t.cod_via = $1 ORDER BY t.num_tramo`, [codVia]);
  return { ...rows[0], tramos: tramos.rows };
}

// Una vía se crea siempre junto con su primer tramo (restricción 88)
export function crearVia(d) {
  const nombre = texto(d.nombre, 'nombre', { opcional: true, max: 120 });
  const tipo = texto(d.tipo_via, 'tipo de vía', { max: 20 });
  if (!d.tramo) throw invalido('Una vía debe crearse con su primer tramo');
  return transaccion(async (q) => {
    const { rows } = await q('INSERT INTO via (nombre, tipo_via) VALUES ($1, $2) RETURNING cod_via', [nombre, tipo]);
    const codVia = rows[0].cod_via;
    const num = await insertarTramo(q, codVia, d.tramo);
    return { cod_via: codVia, num_tramo: num };
  });
}

export async function actualizarVia(cod, d) {
  const { rowCount } = await consultar(
    'UPDATE via SET nombre = $2, tipo_via = $3 WHERE cod_via = $1',
    [numero(cod, 'cod_via', { entero: true }), texto(d.nombre, 'nombre', { opcional: true, max: 120 }), texto(d.tipo_via, 'tipo de vía', { max: 20 })]);
  if (!rowCount) throw noEncontrado('La vía no existe');
  return obtenerVia(cod);
}

// Elimina la vía con sus tramos, modos y los nodos que queden sin uso. Si una parada, un acceso
// de hito, un comercio o una incidencia usa algún tramo, la base lo impide (409).
export function eliminarVia(cod) {
  const codVia = numero(cod, 'cod_via', { entero: true });
  return transaccion(async (q) => {
    const { rowCount } = await q('SELECT 1 FROM via WHERE cod_via = $1', [codVia]);
    if (!rowCount) throw noEncontrado('La vía no existe');
    const { rows } = await q('SELECT cod_nodo_inicio, cod_nodo_fin FROM tramo WHERE cod_via = $1', [codVia]);
    await q('DELETE FROM modo_permitido_tramo WHERE cod_via = $1', [codVia]);
    await q('DELETE FROM tramo WHERE cod_via = $1', [codVia]);
    await q('DELETE FROM via WHERE cod_via = $1', [codVia]);
    await limpiarNodosHuerfanos(q, rows.flatMap((r) => [r.cod_nodo_inicio, r.cod_nodo_fin]));
    return { eliminado: true };
  });
}

// ============================== PARADAS ==============================

export function listarParadas(params) {
  const leer = (k) => (params?.get ? params.get(k) : params?.[k]);
  const filtros = [];
  if (leer('modalidad')) filtros.push({ sql: 'modalidad = ?', valor: leer('modalidad') });
  if (leer('estado')) filtros.push({ sql: 'estado_disponibilidad = ?', valor: leer('estado') });
  return listar(consultar, {
    select: `cod_terminal, nombre, modalidad, tarifa_basica, nivel_accesibilidad, estado_disponibilidad,
             to_char(hora_apertura, 'HH24:MI') AS hora_apertura, to_char(hora_cierre, 'HH24:MI') AS hora_cierre,
             frecuencia_promedio, aforo_maximo, cod_via, num_tramo`,
    from: 'parada',
    filtros,
    columnasBuscar: ['cod_terminal', 'nombre', 'modalidad', 'estado_disponibilidad'],
    columnasOrden: ['cod_terminal', 'nombre', 'modalidad', 'tarifa_basica', 'nivel_accesibilidad',
      'estado_disponibilidad', 'frecuencia_promedio', 'aforo_maximo'],
    ordenDefecto: 'nombre',
  }, params);
}

export async function obtenerParada(cod) {
  const codigo = texto(cod, 'código de terminal', { max: 20 });
  const { rows } = await consultar(
    `SELECT cod_terminal, nombre, modalidad, tarifa_basica, nivel_accesibilidad, latitud, longitud, elevacion,
            to_char(hora_apertura, 'HH24:MI') AS hora_apertura, to_char(hora_cierre, 'HH24:MI') AS hora_cierre,
            estado_disponibilidad, frecuencia_promedio, aforo_maximo, cod_via, num_tramo, distancia_inicio
       FROM parada WHERE cod_terminal = $1`, [codigo]);
  if (!rows[0]) throw noEncontrado('La parada no existe');
  const equipamiento = await consultar('SELECT equipamiento FROM equipamiento_parada WHERE cod_terminal = $1 ORDER BY 1', [codigo]);
  const cercanas = await consultar(
    `SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito FROM cercana_a
      WHERE cod_terminal = $1 ORDER BY 1, 2, 3, 4`, [codigo]);
  return { ...rows[0], equipamiento: equipamiento.rows.map((r) => r.equipamiento), hitos_cercanos: cercanas.rows };
}

function datosParada(d) {
  return [
    texto(d.nombre, 'nombre', { max: 150 }),
    texto(d.modalidad, 'modalidad', { max: 30 }),
    numero(d.tarifa_basica, 'tarifa básica', { min: 0 }),
    texto(d.nivel_accesibilidad, 'nivel de accesibilidad', { max: 10 }),
    numero(d.latitud, 'latitud', { min: -90, max: 90 }),
    numero(d.longitud, 'longitud', { min: -180, max: 180 }),
    numero(d.elevacion, 'elevación'),
    hora(d.hora_apertura, 'hora de apertura'),
    hora(d.hora_cierre, 'hora de cierre'),
    texto(d.estado_disponibilidad, 'estado de disponibilidad', { max: 20 }),
    numero(d.frecuencia_promedio, 'frecuencia promedio', { entero: true, min: 1 }),
    numero(d.aforo_maximo, 'aforo máximo', { entero: true, min: 1 }),
    numero(d.cod_via, 'vía', { entero: true }),
    numero(d.num_tramo, 'tramo', { entero: true }),
    numero(d.distancia_inicio, 'distancia desde el inicio del tramo', { min: 0 }),
  ];
}

async function guardarHijosParada(q, codigo, d) {
  if (Array.isArray(d.equipamiento)) {
    await q('DELETE FROM equipamiento_parada WHERE cod_terminal = $1', [codigo]);
    for (const e of new Set(d.equipamiento.map((x) => String(x).trim()).filter(Boolean))) {
      await q('INSERT INTO equipamiento_parada (cod_terminal, equipamiento) VALUES ($1, $2)', [codigo, e]);
    }
  }
  if (Array.isArray(d.hitos_cercanos)) {
    await q('DELETE FROM cercana_a WHERE cod_terminal = $1', [codigo]);
    for (const h of d.hitos_cercanos) {
      await q(
        `INSERT INTO cercana_a (cod_terminal, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
        [codigo, h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito]);
    }
  }
}

export function crearParada(d) {
  const codigo = texto(d.cod_terminal, 'código de terminal', { max: 20 });
  const valores = datosParada(d);
  return transaccion(async (q) => {
    await q(
      `INSERT INTO parada (cod_terminal, nombre, modalidad, tarifa_basica, nivel_accesibilidad, latitud, longitud,
                           elevacion, hora_apertura, hora_cierre, estado_disponibilidad, frecuencia_promedio,
                           aforo_maximo, cod_via, num_tramo, distancia_inicio)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`, [codigo, ...valores]);
    await guardarHijosParada(q, codigo, d);
    return { cod_terminal: codigo };
  });
}

export function actualizarParada(cod, d) {
  const codigo = texto(cod, 'código de terminal', { max: 20 });
  const valores = datosParada(d);
  return transaccion(async (q) => {
    const { rowCount } = await q(
      `UPDATE parada SET nombre = $2, modalidad = $3, tarifa_basica = $4, nivel_accesibilidad = $5, latitud = $6,
              longitud = $7, elevacion = $8, hora_apertura = $9, hora_cierre = $10, estado_disponibilidad = $11,
              frecuencia_promedio = $12, aforo_maximo = $13, cod_via = $14, num_tramo = $15, distancia_inicio = $16
        WHERE cod_terminal = $1`, [codigo, ...valores]);
    if (!rowCount) throw noEncontrado('La parada no existe');
    await guardarHijosParada(q, codigo, d);
    return { cod_terminal: codigo };
  });
}

// Elimina la parada con su equipamiento y sus hitos cercanos. Si la parada es un paso de alguna ruta,
// la base lo impide (409): hay que quitarla primero de la ruta.
export function eliminarParada(cod) {
  const codigo = texto(cod, 'código de terminal', { max: 20 });
  return transaccion(async (q) => {
    await q('DELETE FROM equipamiento_parada WHERE cod_terminal = $1', [codigo]);
    await q('DELETE FROM cercana_a WHERE cod_terminal = $1', [codigo]);
    const { rowCount } = await q('DELETE FROM parada WHERE cod_terminal = $1', [codigo]);
    if (!rowCount) throw noEncontrado('La parada no existe');
    return { eliminado: true };
  });
}
