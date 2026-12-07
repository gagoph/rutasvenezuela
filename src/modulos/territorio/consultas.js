// Autor: Samuel Sangroni (C.I. 30.849.206)
// Módulo: territorio. Consultas y transacciones parametrizadas para Territorio, Categorías, Hitos y Eventos.
import { ejecutar, consultar, transaccion } from '@/lib/db';
import { listar } from '@/lib/listado';
import { texto, numero, hora, lista, invalido, noEncontrado } from '@/lib/api';

const ESTADOS_HITO = [
  'disponible',
  'en restauración',
  'clausurado temporalmente',
  'cerrado permanentemente',
];

const DIAS_SEMANA = [
  'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
];

function fechaHoraInput(v, nombre) {
  const t = texto(v, nombre, { max: 30 });
  const limpio = t.replace('T', ' ');
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(limpio)) {
    throw invalido(`El campo "${nombre}" debe tener formato fecha y hora válido`);
  }
  return limpio;
}

// =============================================
// 1. DELIMITACIÓN TERRITORIAL (REQ-CRUD-01)
// =============================================

export async function obtenerArbolTerritorio() {
  const [estados, municipios, parroquias] = await Promise.all([
    consultar('SELECT nombre_estado FROM estado ORDER BY nombre_estado'),
    consultar('SELECT nombre_estado, nombre_municipio FROM municipio ORDER BY nombre_estado, nombre_municipio'),
    consultar(`
      SELECT p.nombre_estado, p.nombre_municipio, p.nombre_parroquia,
             COUNT(h.nombre_hito)::int AS num_hitos
      FROM parroquia p
      LEFT JOIN hito h
        ON h.nombre_estado = p.nombre_estado
       AND h.nombre_municipio = p.nombre_municipio
       AND h.nombre_parroquia = p.nombre_parroquia
      GROUP BY p.nombre_estado, p.nombre_municipio, p.nombre_parroquia
      ORDER BY p.nombre_estado, p.nombre_municipio, p.nombre_parroquia
    `),
  ]);

  const conteoMun = new Map();
  for (const m of municipios) {
    conteoMun.set(m.nombre_municipio, (conteoMun.get(m.nombre_municipio) ?? 0) + 1);
  }
  const conteoPar = new Map();
  for (const p of parroquias) {
    conteoPar.set(p.nombre_parroquia, (conteoPar.get(p.nombre_parroquia) ?? 0) + 1);
  }

  return {
    estados: estados.map((e) => ({
      nombre_estado: e.nombre_estado,
      municipios: municipios
        .filter((m) => m.nombre_estado === e.nombre_estado)
        .map((m) => ({
          nombre_estado: m.nombre_estado,
          nombre_municipio: m.nombre_municipio,
          homonimo: (conteoMun.get(m.nombre_municipio) ?? 0) > 1,
          parroquias: parroquias
            .filter((p) => p.nombre_estado === m.nombre_estado && p.nombre_municipio === m.nombre_municipio)
            .map((p) => ({
              nombre_estado: p.nombre_estado,
              nombre_municipio: p.nombre_municipio,
              nombre_parroquia: p.nombre_parroquia,
              num_hitos: p.num_hitos,
              homonimo: (conteoPar.get(p.nombre_parroquia) ?? 0) > 1,
            })),
        })),
    })),
  };
}

export async function crearTerritorio(datos) {
  const nivel = texto(datos.nivel, 'nivel');

  if (nivel === 'estado') {
    const est = texto(datos.nombre_estado, 'Estado', { max: 100 });
    const mun = texto(datos.nombre_municipio, 'Primer municipio', { max: 100 });
    const par = texto(datos.nombre_parroquia, 'Primera parroquia', { max: 100 });
    await transaccion(async (c) => {
      await c.query('INSERT INTO estado (nombre_estado) VALUES ($1)', [est]);
      await c.query('INSERT INTO municipio (nombre_estado, nombre_municipio) VALUES ($1, $2)', [est, mun]);
      await c.query(
        'INSERT INTO parroquia (nombre_estado, nombre_municipio, nombre_parroquia) VALUES ($1, $2, $3)',
        [est, mun, par],
      );
    });
    return { mensaje: 'Estado registrado con su municipio y parroquia inicial' };
  }

  if (nivel === 'municipio') {
    const est = texto(datos.nombre_estado, 'Estado', { max: 100 });
    const mun = texto(datos.nombre_municipio, 'Municipio', { max: 100 });
    const par = texto(datos.nombre_parroquia, 'Primera parroquia', { max: 100 });
    await transaccion(async (c) => {
      await c.query('INSERT INTO municipio (nombre_estado, nombre_municipio) VALUES ($1, $2)', [est, mun]);
      await c.query(
        'INSERT INTO parroquia (nombre_estado, nombre_municipio, nombre_parroquia) VALUES ($1, $2, $3)',
        [est, mun, par],
      );
    });
    return { mensaje: 'Municipio registrado con su parroquia inicial' };
  }

  if (nivel === 'parroquia') {
    const est = texto(datos.nombre_estado, 'Estado', { max: 100 });
    const mun = texto(datos.nombre_municipio, 'Municipio', { max: 100 });
    const par = texto(datos.nombre_parroquia, 'Parroquia', { max: 100 });
    await ejecutar(
      'INSERT INTO parroquia (nombre_estado, nombre_municipio, nombre_parroquia) VALUES ($1, $2, $3)',
      [est, mun, par],
    );
    return { mensaje: 'Parroquia registrada' };
  }

  throw invalido('Nivel territorial inválido (debe ser estado, municipio o parroquia)');
}

export async function renombrarTerritorio(datos) {
  const nivel = texto(datos.nivel, 'nivel');
  const nuevoNombre = texto(datos.nuevo_nombre, 'Nuevo nombre', { max: 100 });

  if (nivel === 'estado') {
    const actual = texto(datos.nombre_estado, 'Estado actual', { max: 100 });
    const r = await ejecutar('UPDATE estado SET nombre_estado = $1 WHERE nombre_estado = $2', [nuevoNombre, actual]);
    if (r.rowCount === 0) throw noEncontrado('No se encontró el estado');
    return { mensaje: 'Estado actualizado' };
  }

  if (nivel === 'municipio') {
    const est = texto(datos.nombre_estado, 'Estado', { max: 100 });
    const actual = texto(datos.nombre_municipio, 'Municipio actual', { max: 100 });
    const r = await ejecutar(
      'UPDATE municipio SET nombre_municipio = $1 WHERE nombre_estado = $2 AND nombre_municipio = $3',
      [nuevoNombre, est, actual],
    );
    if (r.rowCount === 0) throw noEncontrado('No se encontró el municipio');
    return { mensaje: 'Municipio actualizado' };
  }

  if (nivel === 'parroquia') {
    const est = texto(datos.nombre_estado, 'Estado', { max: 100 });
    const mun = texto(datos.nombre_municipio, 'Municipio', { max: 100 });
    const actual = texto(datos.nombre_parroquia, 'Parroquia actual', { max: 100 });
    const r = await ejecutar(
      'UPDATE parroquia SET nombre_parroquia = $1 WHERE nombre_estado = $2 AND nombre_municipio = $3 AND nombre_parroquia = $4',
      [nuevoNombre, est, mun, actual],
    );
    if (r.rowCount === 0) throw noEncontrado('No se encontró la parroquia');
    return { mensaje: 'Parroquia actualizada' };
  }

  throw invalido('Nivel territorial inválido');
}

export async function eliminarTerritorio(params) {
  const nivel = texto(params.get('nivel'), 'nivel');

  if (nivel === 'estado') {
    const est = texto(params.get('estado'), 'Estado', { max: 100 });
    const r = await ejecutar('DELETE FROM estado WHERE nombre_estado = $1', [est]);
    if (r.rowCount === 0) throw noEncontrado('No se encontró el estado');
    return { mensaje: 'Estado eliminado' };
  }

  if (nivel === 'municipio') {
    const est = texto(params.get('estado'), 'Estado', { max: 100 });
    const mun = texto(params.get('municipio'), 'Municipio', { max: 100 });
    const r = await ejecutar(
      'DELETE FROM municipio WHERE nombre_estado = $1 AND nombre_municipio = $2',
      [est, mun],
    );
    if (r.rowCount === 0) throw noEncontrado('No se encontró el municipio');
    return { mensaje: 'Municipio eliminado' };
  }

  if (nivel === 'parroquia') {
    const est = texto(params.get('estado'), 'Estado', { max: 100 });
    const mun = texto(params.get('municipio'), 'Municipio', { max: 100 });
    const par = texto(params.get('parroquia'), 'Parroquia', { max: 100 });
    const r = await ejecutar(
      'DELETE FROM parroquia WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3',
      [est, mun, par],
    );
    if (r.rowCount === 0) throw noEncontrado('No se encontró la parroquia');
    return { mensaje: 'Parroquia eliminada' };
  }

  throw invalido('Nivel territorial inválido');
}

// =============================================
// 2. CATEGORÍAS (REQ-CRUD-03)
// =============================================

export function listarCategorias(params) {
  return listar(ejecutar, {
    select: 'nombre_categoria, descripcion',
    from: 'categoria',
    columnasBuscar: ['nombre_categoria', 'descripcion'],
    columnasOrden: ['nombre_categoria', 'descripcion'],
    ordenDefecto: 'nombre_categoria',
  }, params);
}

export async function obtenerCategoria(nombre) {
  const filas = await consultar(
    'SELECT nombre_categoria, descripcion FROM categoria WHERE nombre_categoria = $1',
    [nombre],
  );
  if (filas.length === 0) throw noEncontrado('Categoría no encontrada');
  return filas[0];
}

export async function crearCategoria(datos) {
  const nombre = texto(datos.nombre_categoria, 'Nombre de la categoría', { max: 100 });
  const descripcion = texto(datos.descripcion, 'Descripción', { opcional: true, max: 500 });
  const r = await ejecutar(
    'INSERT INTO categoria (nombre_categoria, descripcion) VALUES ($1, $2) RETURNING nombre_categoria, descripcion',
    [nombre, descripcion],
  );
  return r.rows[0];
}

export async function actualizarCategoria(nombreActual, datos) {
  const nombreNuevo = texto(datos.nombre_categoria, 'Nombre de la categoría', { max: 100 });
  const descripcion = texto(datos.descripcion, 'Descripción', { opcional: true, max: 500 });
  const r = await ejecutar(
    'UPDATE categoria SET nombre_categoria = $1, descripcion = $2 WHERE nombre_categoria = $3 RETURNING nombre_categoria, descripcion',
    [nombreNuevo, descripcion, nombreActual],
  );
  if (r.rowCount === 0) throw noEncontrado('Categoría no encontrada');
  return r.rows[0];
}

export async function eliminarCategoria(nombre) {
  const r = await ejecutar('DELETE FROM categoria WHERE nombre_categoria = $1', [nombre]);
  if (r.rowCount === 0) throw noEncontrado('Categoría no encontrada');
  return { mensaje: 'Categoría eliminada' };
}

// =============================================
// 3. HITOS, HORARIOS, ACCESOS Y EVENTOS (REQ-CRUD-03 y REQ-CRUD-04)
// =============================================

export function listarHitos(params) {
  const filtros = [];
  const estado = params.get('estado');
  const municipio = params.get('municipio');
  const parroquia = params.get('parroquia');
  const estadoOperativo = params.get('estado_operativo');
  const categoria = params.get('categoria');

  if (estado) filtros.push({ sql: 'h.nombre_estado = ?', valor: estado });
  if (municipio) filtros.push({ sql: 'h.nombre_municipio = ?', valor: municipio });
  if (parroquia) filtros.push({ sql: 'h.nombre_parroquia = ?', valor: parroquia });
  if (estadoOperativo) filtros.push({ sql: 'h.estado_operativo = ?', valor: estadoOperativo });
  if (categoria) {
    filtros.push({
      sql: `EXISTS (
        SELECT 1 FROM clasifica cl
        WHERE cl.nombre_estado = h.nombre_estado
          AND cl.nombre_municipio = h.nombre_municipio
          AND cl.nombre_parroquia = h.nombre_parroquia
          AND cl.nombre_hito = h.nombre_hito
          AND cl.nombre_categoria = ?
      )`,
      valor: categoria,
    });
  }

  return listar(ejecutar, {
    select: `
      h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito,
      h.estado_operativo, h.libre_acceso, h.latitud, h.longitud, h.elevacion, h.altura_en_estructura,
      COALESCE(
        ARRAY(
          SELECT cl.nombre_categoria FROM clasifica cl
          WHERE cl.nombre_estado = h.nombre_estado
            AND cl.nombre_municipio = h.nombre_municipio
            AND cl.nombre_parroquia = h.nombre_parroquia
            AND cl.nombre_hito = h.nombre_hito
          ORDER BY cl.nombre_categoria
        ), ARRAY[]::varchar[]
      ) AS categorias
    `,
    from: 'hito h',
    columnasBuscar: ['h.nombre_hito', 'h.nombre_parroquia', 'h.nombre_municipio', 'h.nombre_estado'],
    columnasOrden: {
      nombre_hito: 'h.nombre_hito',
      nombre_parroquia: 'h.nombre_parroquia',
      nombre_municipio: 'h.nombre_municipio',
      nombre_estado: 'h.nombre_estado',
      estado_operativo: 'h.estado_operativo',
      libre_acceso: 'h.libre_acceso',
    },
    ordenDefecto: 'h.nombre_hito',
    filtros,
  }, params);
}

export async function obtenerHito(est, mun, par, nom) {
  const filas = await consultar(
    `SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            estado_operativo, libre_acceso, latitud, longitud, elevacion, altura_en_estructura
     FROM hito
     WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4`,
    [est, mun, par, nom],
  );
  if (filas.length === 0) throw noEncontrado('Hito no encontrado');

  const [categorias, horarios, accesos, eventos, paradas, anclajes] = await Promise.all([
    consultar(
      `SELECT nombre_categoria FROM clasifica
       WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4
       ORDER BY nombre_categoria`,
      [est, mun, par, nom],
    ),
    consultar(
      `SELECT dia_semana,
              TO_CHAR(hora_apertura, 'HH24:MI') AS hora_apertura,
              TO_CHAR(hora_cierre, 'HH24:MI') AS hora_cierre
       FROM horario_hito
       WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4
       ORDER BY array_position(ARRAY['lunes','martes','miércoles','jueves','viernes','sábado','domingo']::varchar[], dia_semana), hora_apertura`,
      [est, mun, par, nom],
    ),
    consultar(
      `SELECT ap.cod_via,
              COALESCE(to_jsonb(v)->>'nombre', to_jsonb(v)->>'nombre_via', 'Vía ' || v.cod_via::text) AS nombre_via,
              ap.num_tramo, t.longitud AS longitud_tramo, ap.distancia_inicio
       FROM accede_por ap
       JOIN tramo t ON t.cod_via = ap.cod_via AND t.num_tramo = ap.num_tramo
       JOIN via v ON v.cod_via = ap.cod_via
       WHERE ap.nombre_estado = $1 AND ap.nombre_municipio = $2 AND ap.nombre_parroquia = $3 AND ap.nombre_hito = $4
       ORDER BY ap.cod_via, ap.num_tramo`,
      [est, mun, par, nom],
    ),
    consultar(
      `SELECT nombre_evento,
              TO_CHAR(fecha_hora_inicio, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_inicio,
              TO_CHAR(fecha_hora_fin, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_fin,
              descripcion
       FROM evento
       WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4
       ORDER BY fecha_hora_inicio DESC`,
      [est, mun, par, nom],
    ),
    consultar(
      `SELECT p.cod_terminal, p.nombre, p.modalidad, p.estado_disponibilidad
       FROM cercana_a ca
       JOIN parada p ON p.cod_terminal = ca.cod_terminal
       WHERE ca.nombre_estado = $1 AND ca.nombre_municipio = $2 AND ca.nombre_parroquia = $3 AND ca.nombre_hito = $4
       ORDER BY p.nombre`,
      [est, mun, par, nom],
    ),
    consultar(
      `SELECT pa.num_anclaje, pa.id_recurso_3d, pa.latitud, pa.longitud, pa.altitud_suelo,
              pa.azimut, pa.inclinacion, pa.rotacion, pa.radio_activacion, pa.escala,
              COALESCE(
                ARRAY(
                  SELECT ha.hipervinculo FROM hipervinculo_anclaje ha
                  WHERE ha.nombre_estado = pa.nombre_estado
                    AND ha.nombre_municipio = pa.nombre_municipio
                    AND ha.nombre_parroquia = pa.nombre_parroquia
                    AND ha.nombre_hito = pa.nombre_hito
                    AND ha.num_anclaje = pa.num_anclaje
                  ORDER BY ha.hipervinculo
                ), ARRAY[]::varchar[]
              ) AS hipervinculos
       FROM punto_anclaje pa
       WHERE pa.nombre_estado = $1 AND pa.nombre_municipio = $2 AND pa.nombre_parroquia = $3 AND pa.nombre_hito = $4
       ORDER BY pa.num_anclaje`,
      [est, mun, par, nom],
    ),
  ]);

  return {
    ...filas[0],
    categorias: categorias.map((c) => c.nombre_categoria),
    horarios,
    accesos,
    eventos,
    paradas_cercanas: paradas,
    anclajes,
  };
}

function validarDatosHito(datos) {
  const nombre_estado = texto(datos.nombre_estado, 'Estado', { max: 100 });
  const nombre_municipio = texto(datos.nombre_municipio, 'Municipio', { max: 100 });
  const nombre_parroquia = texto(datos.nombre_parroquia, 'Parroquia', { max: 100 });
  const nombre_hito = texto(datos.nombre_hito, 'Nombre del hito', { max: 150 });
  const estado_operativo = texto(datos.estado_operativo, 'Estado operativo', { max: 40 });
  if (!ESTADOS_HITO.includes(estado_operativo)) {
    throw invalido('Estado operativo no válido');
  }
  const libre_acceso = Boolean(datos.libre_acceso);
  const latitud = numero(datos.latitud, 'Latitud', { min: -90, max: 90 });
  const longitud = numero(datos.longitud, 'Longitud', { min: -180, max: 180 });
  const elevacion = numero(datos.elevacion, 'Elevación (m s. n. m.)');
  const altura_en_estructura = numero(datos.altura_en_estructura, 'Altura en la estructura', { opcional: true });

  const categorias = [...new Set(lista(datos.categorias, 'Categorías', { minimo: 1 }).map((c) => texto(c, 'Categoría')))];

  const horarios = libre_acceso
    ? []
    : lista(datos.horarios, 'Horarios de visita', { minimo: 1 }).map((h, idx) => {
        const dia = texto(h.dia_semana, `Día del horario #${idx + 1}`);
        if (!DIAS_SEMANA.includes(dia)) throw invalido(`Día inválido en horario #${idx + 1}`);
        return {
          dia_semana: dia,
          hora_apertura: hora(h.hora_apertura, `Hora de apertura #${idx + 1}`),
          hora_cierre: hora(h.hora_cierre, `Hora de cierre #${idx + 1}`),
        };
      });

  const accesos = lista(datos.accesos ?? [], 'Accesos a la red de vías').map((a, idx) => ({
    cod_via: numero(a.cod_via, `Vía del acceso #${idx + 1}`, { entero: true, min: 1 }),
    num_tramo: numero(a.num_tramo, `Tramo del acceso #${idx + 1}`, { entero: true, min: 1 }),
    distancia_inicio: numero(a.distancia_inicio, `Distancia del acceso #${idx + 1}`, { min: 0 }),
  }));

  return {
    nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
    estado_operativo, libre_acceso, latitud, longitud, elevacion, altura_en_estructura,
    categorias, horarios, accesos,
  };
}

export async function crearHito(datos) {
  const h = validarDatosHito(datos);
  await transaccion(async (c) => {
    await c.query(
      `INSERT INTO hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                         estado_operativo, libre_acceso, latitud, longitud, elevacion, altura_en_estructura)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito,
        h.estado_operativo, h.libre_acceso, h.latitud, h.longitud, h.elevacion, h.altura_en_estructura,
      ],
    );
    for (const cat of h.categorias) {
      await c.query(
        `INSERT INTO clasifica (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, nombre_categoria)
         VALUES ($1, $2, $3, $4, $5)`,
        [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, cat],
      );
    }
    for (const hor of h.horarios) {
      await c.query(
        `INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, hor.dia_semana, hor.hora_apertura, hor.hora_cierre],
      );
    }
    for (const acc of h.accesos) {
      await c.query(
        `INSERT INTO accede_por (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, cod_via, num_tramo, distancia_inicio)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, acc.cod_via, acc.num_tramo, acc.distancia_inicio],
      );
    }
  });
  return obtenerHito(h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito);
}

export async function actualizarHito(estActual, munActual, parActual, nomActual, datos) {
  const h = validarDatosHito(datos);
  await transaccion(async (c) => {
    await c.query(
      'DELETE FROM horario_hito WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4',
      [estActual, munActual, parActual, nomActual],
    );
    await c.query(
      'DELETE FROM clasifica WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4',
      [estActual, munActual, parActual, nomActual],
    );

    const r = await c.query(
      `UPDATE hito
       SET nombre_estado = $1, nombre_municipio = $2, nombre_parroquia = $3, nombre_hito = $4,
           estado_operativo = $5, libre_acceso = $6, latitud = $7, longitud = $8,
           elevacion = $9, altura_en_estructura = $10
       WHERE nombre_estado = $11 AND nombre_municipio = $12 AND nombre_parroquia = $13 AND nombre_hito = $14`,
      [
        h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito,
        h.estado_operativo, h.libre_acceso, h.latitud, h.longitud, h.elevacion, h.altura_en_estructura,
        estActual, munActual, parActual, nomActual,
      ],
    );
    if (r.rowCount === 0) throw noEncontrado('Hito no encontrado');

    for (const cat of h.categorias) {
      await c.query(
        `INSERT INTO clasifica (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, nombre_categoria)
         VALUES ($1, $2, $3, $4, $5)`,
        [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, cat],
      );
    }
    for (const hor of h.horarios) {
      await c.query(
        `INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, hor.dia_semana, hor.hora_apertura, hor.hora_cierre],
      );
    }

    for (const acc of h.accesos) {
      await c.query(
        `INSERT INTO accede_por (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, cod_via, num_tramo, distancia_inicio)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, cod_via, num_tramo)
         DO UPDATE SET distancia_inicio = EXCLUDED.distancia_inicio`,
        [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, acc.cod_via, acc.num_tramo, acc.distancia_inicio],
      );
    }
    const existentes = await c.query(
      'SELECT cod_via, num_tramo FROM accede_por WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4',
      [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito],
    );
    const clavesNuevas = new Set(h.accesos.map((a) => `${a.cod_via}-${a.num_tramo}`));
    for (const row of existentes.rows) {
      if (!clavesNuevas.has(`${row.cod_via}-${row.num_tramo}`)) {
        await c.query(
          'DELETE FROM accede_por WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4 AND cod_via = $5 AND num_tramo = $6',
          [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, row.cod_via, row.num_tramo],
        );
      }
    }
  });
  return obtenerHito(h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito);
}

export async function eliminarHito(est, mun, par, nom) {
  const r = await ejecutar(
    'DELETE FROM hito WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4',
    [est, mun, par, nom],
  );
  if (r.rowCount === 0) throw noEncontrado('Hito no encontrado');
  return { mensaje: 'Hito eliminado' };
}

export async function crearEvento(est, mun, par, nom, datos) {
  const nombre_evento = texto(datos.nombre_evento, 'Nombre del evento', { max: 150 });
  const fecha_hora_inicio = fechaHoraInput(datos.fecha_hora_inicio, 'Fecha y hora de inicio');
  const fecha_hora_fin = fechaHoraInput(datos.fecha_hora_fin, 'Fecha y hora de fin');
  const descripcion = texto(datos.descripcion, 'Descripción', { opcional: true, max: 1000 });

  const r = await ejecutar(
    `INSERT INTO evento (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                         nombre_evento, fecha_hora_inicio, fecha_hora_fin, descripcion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING nombre_evento,
               TO_CHAR(fecha_hora_inicio, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_inicio,
               TO_CHAR(fecha_hora_fin, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_fin,
               descripcion`,
    [est, mun, par, nom, nombre_evento, fecha_hora_inicio, fecha_hora_fin, descripcion],
  );
  return r.rows[0];
}

export async function actualizarEvento(est, mun, par, nom, datos) {
  const nombreActual = texto(datos.nombre_evento_actual, 'Evento actual', { max: 150 });
  const inicioActual = fechaHoraInput(datos.fecha_hora_inicio_actual, 'Inicio actual');
  const nombre_evento = texto(datos.nombre_evento, 'Nombre del evento', { max: 150 });
  const fecha_hora_inicio = fechaHoraInput(datos.fecha_hora_inicio, 'Fecha y hora de inicio');
  const fecha_hora_fin = fechaHoraInput(datos.fecha_hora_fin, 'Fecha y hora de fin');
  const descripcion = texto(datos.descripcion, 'Descripción', { opcional: true, max: 1000 });

  const r = await ejecutar(
    `UPDATE evento
     SET nombre_evento = $1, fecha_hora_inicio = $2, fecha_hora_fin = $3, descripcion = $4
     WHERE nombre_estado = $5 AND nombre_municipio = $6 AND nombre_parroquia = $7 AND nombre_hito = $8
       AND nombre_evento = $9 AND fecha_hora_inicio = $10
     RETURNING nombre_evento,
               TO_CHAR(fecha_hora_inicio, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_inicio,
               TO_CHAR(fecha_hora_fin, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_fin,
               descripcion`,
    [nombre_evento, fecha_hora_inicio, fecha_hora_fin, descripcion, est, mun, par, nom, nombreActual, inicioActual],
  );
  if (r.rowCount === 0) throw noEncontrado('Evento no encontrado');
  return r.rows[0];
}

export async function eliminarEvento(est, mun, par, nom, params) {
  const nombre_evento = texto(params.get('nombre_evento'), 'Nombre del evento', { max: 150 });
  const fecha_hora_inicio = fechaHoraInput(params.get('fecha_hora_inicio'), 'Fecha y hora de inicio');
  const r = await ejecutar(
    `DELETE FROM evento
     WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4
       AND nombre_evento = $5 AND fecha_hora_inicio = $6`,
    [est, mun, par, nom, nombre_evento, fecha_hora_inicio],
  );
  if (r.rowCount === 0) throw noEncontrado('Evento no encontrado');
  return { mensaje: 'Evento eliminado' };
}

export async function obtenerHitoPorIndice(indice) {
  const filas = await consultar(
    `SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito
     FROM hito
     ORDER BY nombre_hito
     LIMIT 1 OFFSET $1`,
    [indice - 1],
  );
  if (filas.length === 0) throw noEncontrado('Hito no encontrado');
  const f = filas[0];
  return obtenerHito(f.nombre_estado, f.nombre_municipio, f.nombre_parroquia, f.nombre_hito);
}

export async function obtenerOpcionesHito() {
  const [estados, municipios, parroquias, categorias, tramos, hitos] = await Promise.all([
    consultar('SELECT nombre_estado FROM estado ORDER BY nombre_estado'),
    consultar('SELECT nombre_estado, nombre_municipio FROM municipio ORDER BY nombre_estado, nombre_municipio'),
    consultar('SELECT nombre_estado, nombre_municipio, nombre_parroquia FROM parroquia ORDER BY nombre_estado, nombre_municipio, nombre_parroquia'),
    consultar('SELECT nombre_categoria FROM categoria ORDER BY nombre_categoria'),
    consultar(`
      SELECT t.cod_via,
             COALESCE(to_jsonb(v)->>'nombre', to_jsonb(v)->>'nombre_via', 'Vía ' || v.cod_via::text) AS nombre_via,
             t.num_tramo, t.longitud
      FROM tramo t
      JOIN via v ON v.cod_via = t.cod_via
      ORDER BY t.cod_via, t.num_tramo
    `),
    consultar(`
      SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, latitud, longitud, elevacion
      FROM hito
      ORDER BY nombre_estado, nombre_hito
    `),
  ]);

  return {
    estados: estados.map((e) => e.nombre_estado),
    municipios,
    parroquias,
    categorias: categorias.map((c) => c.nombre_categoria),
    tramos,
    hitos,
  };
}