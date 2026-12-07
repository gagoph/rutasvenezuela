// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: recorridos. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
//
// CRUD-14: recorridos y visitas (V-05), evaluar (V-06) y mis evaluaciones (V-13).
// Todo se filtra por el visitante de la sesión (permisos.js): nunca se recibe su documento del cliente.
// Las reglas las cuida la base: R25 (fin después del inicio), R26 (recorrido o visita), R27 (solo
// recorridos completados y nunca antes de ese día), R32 (una evaluación por recorrido o visita) y
// el paso 8 de 07 (nada en el futuro).
// Las fechas se devuelven como texto (to_char) para que no cambien con la zona horaria de Node.
// La "clave" de un recorrido o una visita es su fecha y hora (AAAA-MM-DDTHH:MM:SS): junto con el
// documento del visitante forma su llave primaria, y se usa en las URL.
import { consultar, ejecutar } from '@/lib/db';
import { listar } from '@/lib/listado';
import { ErrorApi, invalido, noEncontrado, numero, texto } from '@/lib/api';
import { conMensajes } from './errores';

// "Ahora" y "hoy" en Venezuela: Supabase trabaja en UTC.
const AHORA = `(now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0)`;
const HOY = `(now() AT TIME ZONE 'America/Caracas')::DATE`;
const CLAVE = (col) => `to_char(${col}, 'YYYY-MM-DD"T"HH24:MI:SS')`;
const FECHA_HORA = (col) => `to_char(${col}, 'YYYY-MM-DD HH24:MI')`;

// ---------- validación ----------

/** Fecha y hora AAAA-MM-DD HH:MM(:SS), con "T" o espacio. Devuelve 'AAAA-MM-DD HH:MM:SS'. */
function fechaHora(v, nombre, { opcional = false } = {}) {
  const t = texto(v, nombre, { opcional, max: 19 });
  if (t === null) return null;
  const n = t.replace('T', ' ');
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(n)) {
    throw invalido(`El campo "${nombre}" debe tener fecha y hora (AAAA-MM-DD HH:MM)`);
  }
  return n.length === 16 ? `${n}:00` : n;
}

const escala = (v, nombre) => numero(v, nombre, { entero: true, min: 1, max: 5 });

// Los filtros del listado siempre empiezan por el visitante de la sesión
const delVisitante = (vis) => [
  { sql: 'tipo_documento = ?', valor: vis.tipo_doc },
  { sql: 'num_documento = ?', valor: vis.num_doc },
];

/** Cantidades para las pestañas de V-05 y V-13 (no dependen de la búsqueda). */
async function conteo(vis) {
  const [fila] = await consultar(
    `SELECT (SELECT count(*)::int FROM recorrido WHERE (tipo_documento, num_documento) = ($1, $2)) AS recorridos,
            (SELECT count(*)::int FROM recorrido WHERE (tipo_documento, num_documento) = ($1, $2)
                                                   AND fecha_hora_fin IS NULL) AS en_curso,
            (SELECT count(*)::int FROM visita WHERE (tipo_documento, num_documento) = ($1, $2)) AS visitas,
            (SELECT count(*)::int FROM evaluacion WHERE (tipo_doc_rec, num_doc_rec) = ($1, $2)) AS evaluaciones_recorridos,
            (SELECT count(*)::int FROM evaluacion WHERE (tipo_doc_vis, num_doc_vis) = ($1, $2)) AS evaluaciones_visitas`,
    [vis.tipo_doc, vis.num_doc]);
  return fila;
}

// =====================================================================
// Recorridos (V-05, pestaña Recorridos)
// =====================================================================

const VISTA_RECORRIDOS = `(
  SELECT r.tipo_documento, r.num_documento, r.nombre_estado, r.nombre_municipio, r.nombre_ruta,
         r.fecha_hora_inicio, r.fecha_hora_fin,
         ${CLAVE('r.fecha_hora_inicio')} AS clave,
         ${FECHA_HORA('r.fecha_hora_inicio')} AS inicio,
         ${FECHA_HORA('r.fecha_hora_fin')} AS fin,
         CASE WHEN r.fecha_hora_fin IS NULL THEN 'en curso' ELSE 'completado' END AS estado,
         e.cod_resena, e.calificacion
  FROM recorrido r
  LEFT JOIN evaluacion e
         ON (e.tipo_doc_rec, e.num_doc_rec, e.fecha_hora_ini_rec)
          = (r.tipo_documento, r.num_documento, r.fecha_hora_inicio)
) b`;

export async function listarRecorridos(vis, params) {
  const filtros = delVisitante(vis);
  const estado = params.get('estado');
  if (estado === 'en curso' || estado === 'completado') filtros.push({ sql: 'estado = ?', valor: estado });
  if (params.get('sin_evaluar') === '1') filtros.push({ sql: "estado = 'completado' AND cod_resena IS NULL" });

  const [resultado, cantidades] = await Promise.all([
    listar(ejecutar, {
      select: `clave, nombre_estado, nombre_municipio, nombre_ruta, inicio, fin, estado, cod_resena, calificacion`,
      from: VISTA_RECORRIDOS,
      columnasBuscar: ['nombre_ruta', 'nombre_municipio', 'nombre_estado', 'estado'],
      columnasOrden: {
        ruta: 'nombre_ruta', inicio: 'fecha_hora_inicio', fin: 'fecha_hora_fin',
        estado: 'estado', calificacion: 'calificacion',
      },
      ordenDefecto: 'fecha_hora_inicio',
      filtros,
    }, params),
    conteo(vis),
  ]);
  return { ...resultado, conteo: cantidades };
}

export async function obtenerRecorrido(vis, claveTexto) {
  const inicio = fechaHora(claveTexto, 'Inicio del recorrido');
  const [fila] = await consultar(
    `SELECT clave, nombre_estado, nombre_municipio, nombre_ruta, inicio, fin, estado, cod_resena, calificacion
     FROM ${VISTA_RECORRIDOS}
     WHERE (tipo_documento, num_documento, fecha_hora_inicio) = ($1, $2, $3)`,
    [vis.tipo_doc, vis.num_doc, inicio]);
  if (!fila) throw noEncontrado('No tienes un recorrido que haya comenzado en esa fecha y hora');
  return fila;
}

/** Rutas que el visitante puede seguir: las fijas y las dinámicas que él creó. */
export function rutasParaRecorrer(vis) {
  return consultar(
    `SELECT r.nombre_estado, r.nombre_municipio, r.nombre_ruta,
            CASE WHEN f.nombre_ruta IS NOT NULL THEN 'fija' ELSE 'dinámica' END AS tipo
     FROM ruta r
     LEFT JOIN fija f     ON (f.nombre_estado, f.nombre_municipio, f.nombre_ruta) = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
     LEFT JOIN dinamica d ON (d.nombre_estado, d.nombre_municipio, d.nombre_ruta) = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
     WHERE f.nombre_ruta IS NOT NULL OR (d.tipo_doc_creador, d.num_doc_creador) = ($1, $2)
     ORDER BY r.nombre_ruta, r.nombre_estado, r.nombre_municipio`,
    [vis.tipo_doc, vis.num_doc]);
}

/**
 * Iniciar un recorrido (o registrar uno pasado). Sin "inicio" comienza ahora.
 * Con "fin" queda registrado como completado; el fin necesita un inicio explícito.
 */
export async function iniciarRecorrido(vis, datos) {
  const ruta = datos.ruta ?? {};
  const estado = texto(ruta.nombre_estado, 'Ruta (estado)', { max: 100 });
  const municipio = texto(ruta.nombre_municipio, 'Ruta (municipio)', { max: 100 });
  const nombre = texto(ruta.nombre_ruta, 'Ruta', { max: 120 });
  const inicio = fechaHora(datos.inicio, 'Fecha y hora de inicio', { opcional: true });
  const fin = fechaHora(datos.fin, 'Fecha y hora de fin', { opcional: true });
  if (fin && !inicio) throw invalido('Para registrar un recorrido ya terminado indique también su inicio');

  const permitidas = await rutasParaRecorrer(vis);
  if (!permitidas.some((r) => r.nombre_estado === estado && r.nombre_municipio === municipio && r.nombre_ruta === nombre)) {
    throw invalido('Solo puedes recorrer rutas fijas o rutas dinámicas creadas por ti');
  }

  const [fila] = await conMensajes(() => consultar(
    `INSERT INTO recorrido (tipo_documento, num_documento, fecha_hora_inicio, fecha_hora_fin,
                            nombre_estado, nombre_municipio, nombre_ruta)
     VALUES ($1, $2, COALESCE($3::TIMESTAMP, ${AHORA}), $4, $5, $6, $7)
     RETURNING ${CLAVE('fecha_hora_inicio')} AS clave`,
    [vis.tipo_doc, vis.num_doc, inicio, fin, estado, municipio, nombre]));
  return obtenerRecorrido(vis, fila.clave);
}

/** Finalizar un recorrido en curso. Sin "fin", termina ahora. */
export async function finalizarRecorrido(vis, claveTexto, datos) {
  const inicio = fechaHora(claveTexto, 'Inicio del recorrido');
  const fin = fechaHora(datos?.fin, 'Fecha y hora de fin', { opcional: true });
  const actual = await obtenerRecorrido(vis, inicio);
  if (actual.estado === 'completado') throw new ErrorApi('Este recorrido ya está finalizado', 409);

  await conMensajes(() => ejecutar(
    `UPDATE recorrido SET fecha_hora_fin = COALESCE($4::TIMESTAMP, ${AHORA})
     WHERE (tipo_documento, num_documento, fecha_hora_inicio) = ($1, $2, $3)`,
    [vis.tipo_doc, vis.num_doc, inicio, fin]));
  return obtenerRecorrido(vis, inicio);
}

/** Borrar un recorrido. Si tenía evaluación, se borra con él (ON DELETE CASCADE). */
export async function eliminarRecorrido(vis, claveTexto) {
  const actual = await obtenerRecorrido(vis, claveTexto);
  await conMensajes(() => ejecutar(
    `DELETE FROM recorrido WHERE (tipo_documento, num_documento, fecha_hora_inicio) = ($1, $2, $3)`,
    [vis.tipo_doc, vis.num_doc, fechaHora(actual.clave, 'Inicio del recorrido')]));
  return { eliminado: actual.clave, evaluacion_eliminada: actual.cod_resena ?? null };
}

// =====================================================================
// Visitas (V-05, pestaña Visitas a hitos)
// =====================================================================

const VISTA_VISITAS = `(
  SELECT v.tipo_documento, v.num_documento, v.nombre_estado, v.nombre_municipio, v.nombre_parroquia,
         v.nombre_hito, v.fecha_hora,
         ${CLAVE('v.fecha_hora')} AS clave,
         ${FECHA_HORA('v.fecha_hora')} AS fecha,
         e.cod_resena, e.calificacion
  FROM visita v
  LEFT JOIN evaluacion e
         ON (e.tipo_doc_vis, e.num_doc_vis, e.fecha_hora_vis) = (v.tipo_documento, v.num_documento, v.fecha_hora)
) b`;

export async function listarVisitas(vis, params) {
  const filtros = delVisitante(vis);
  if (params.get('sin_evaluar') === '1') filtros.push({ sql: 'cod_resena IS NULL' });

  const [resultado, cantidades] = await Promise.all([
    listar(ejecutar, {
      select: `clave, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, fecha, cod_resena, calificacion`,
      from: VISTA_VISITAS,
      columnasBuscar: ['nombre_hito', 'nombre_parroquia', 'nombre_municipio', 'nombre_estado'],
      columnasOrden: { hito: 'nombre_hito', fecha: 'fecha_hora', calificacion: 'calificacion', lugar: 'nombre_municipio' },
      ordenDefecto: 'fecha_hora',
      filtros,
    }, params),
    conteo(vis),
  ]);
  return { ...resultado, conteo: cantidades };
}

export async function obtenerVisita(vis, claveTexto) {
  const fecha = fechaHora(claveTexto, 'Fecha de la visita');
  const [fila] = await consultar(
    `SELECT clave, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, fecha, cod_resena, calificacion
     FROM ${VISTA_VISITAS}
     WHERE (tipo_documento, num_documento, fecha_hora) = ($1, $2, $3)`,
    [vis.tipo_doc, vis.num_doc, fecha]);
  if (!fila) throw noEncontrado('No tienes una visita registrada en esa fecha y hora');
  return fila;
}

/** Registrar el paso por un hito. Sin "fecha", es ahora. */
export async function registrarVisita(vis, datos) {
  const hito = datos.hito ?? {};
  const valores = [
    texto(hito.nombre_estado, 'Hito (estado)', { max: 100 }),
    texto(hito.nombre_municipio, 'Hito (municipio)', { max: 100 }),
    texto(hito.nombre_parroquia, 'Hito (parroquia)', { max: 100 }),
    texto(hito.nombre_hito, 'Hito', { max: 100 }),
  ];
  const fecha = fechaHora(datos.fecha, 'Fecha y hora de la visita', { opcional: true });

  const [fila] = await conMensajes(() => consultar(
    `INSERT INTO visita (tipo_documento, num_documento, fecha_hora,
                         nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
     VALUES ($1, $2, COALESCE($3::TIMESTAMP, ${AHORA}), $4, $5, $6, $7)
     RETURNING ${CLAVE('fecha_hora')} AS clave`,
    [vis.tipo_doc, vis.num_doc, fecha, ...valores]));
  return obtenerVisita(vis, fila.clave);
}

/** Borrar una visita. Si tenía evaluación, se borra con ella (ON DELETE CASCADE). */
export async function eliminarVisita(vis, claveTexto) {
  const actual = await obtenerVisita(vis, claveTexto);
  await conMensajes(() => ejecutar(
    `DELETE FROM visita WHERE (tipo_documento, num_documento, fecha_hora) = ($1, $2, $3)`,
    [vis.tipo_doc, vis.num_doc, fechaHora(actual.clave, 'Fecha de la visita')]));
  return { eliminada: actual.clave, evaluacion_eliminada: actual.cod_resena ?? null };
}

// =====================================================================
// Evaluaciones (V-06 y V-13)
// =====================================================================

// El visitante de la evaluación sale del recorrido o de la visita que evalúa (R26).
const VISTA_EVALUACIONES = `(
  SELECT e.cod_resena, e.calificacion, e.indice_seguridad, e.opinion, e.fecha_emision,
         to_char(e.fecha_emision, 'YYYY-MM-DD') AS emision,
         CASE WHEN e.num_doc_rec IS NOT NULL THEN 'recorrido' ELSE 'visita' END AS tipo,
         COALESCE(e.tipo_doc_rec, e.tipo_doc_vis) AS tipo_documento,
         COALESCE(e.num_doc_rec, e.num_doc_vis) AS num_documento,
         COALESCE(r.nombre_ruta, v.nombre_hito) AS evaluado,
         COALESCE(r.nombre_municipio, v.nombre_municipio) || ', ' || COALESCE(r.nombre_estado, v.nombre_estado) AS lugar,
         COALESCE(${CLAVE('e.fecha_hora_ini_rec')}, ${CLAVE('e.fecha_hora_vis')}) AS clave_evaluado,
         ${FECHA_HORA('COALESCE(r.fecha_hora_fin, v.fecha_hora)')} AS fecha_experiencia,
         COALESCE(r.fecha_hora_fin, v.fecha_hora) AS fecha_experiencia_ts
  FROM evaluacion e
  LEFT JOIN recorrido r ON (r.tipo_documento, r.num_documento, r.fecha_hora_inicio)
                         = (e.tipo_doc_rec, e.num_doc_rec, e.fecha_hora_ini_rec)
  LEFT JOIN visita v    ON (v.tipo_documento, v.num_documento, v.fecha_hora)
                         = (e.tipo_doc_vis, e.num_doc_vis, e.fecha_hora_vis)
) b`;

const COLUMNAS_EVALUACION = `cod_resena, calificacion, indice_seguridad, opinion, emision, tipo,
  evaluado, lugar, clave_evaluado, fecha_experiencia`;

export async function listarEvaluaciones(vis, params) {
  const filtros = delVisitante(vis);
  const tipo = params.get('tipo');
  if (tipo === 'recorrido' || tipo === 'visita') filtros.push({ sql: 'tipo = ?', valor: tipo });

  const [resultado, cantidades] = await Promise.all([
    listar(ejecutar, {
      select: COLUMNAS_EVALUACION,
      from: VISTA_EVALUACIONES,
      columnasBuscar: ['cod_resena', 'evaluado', 'lugar', 'opinion'],
      columnasOrden: {
        cod_resena: 'cod_resena', evaluado: 'evaluado', emision: 'fecha_emision',
        calificacion: 'calificacion', indice_seguridad: 'indice_seguridad',
        fecha_experiencia: 'fecha_experiencia_ts', tipo: 'tipo',
      },
      ordenDefecto: 'fecha_emision',
      filtros,
    }, params),
    conteo(vis),
  ]);
  return { ...resultado, conteo: cantidades };
}

const codResena = (v) => numero(v, 'Código de reseña', { entero: true, min: 1 });

export async function obtenerEvaluacion(vis, id) {
  const cod = codResena(id);
  const [fila] = await consultar(
    `SELECT ${COLUMNAS_EVALUACION} FROM ${VISTA_EVALUACIONES}
     WHERE cod_resena = $1 AND (tipo_documento, num_documento) = ($2, $3)`,
    [cod, vis.tipo_doc, vis.num_doc]);
  if (!fila) throw noEncontrado(`No tienes una evaluación con el código ${cod}`);
  return fila;
}

/**
 * Lo que se va a evaluar en V-06 (?recorrido=clave o ?visita=clave): qué es, si se puede
 * evaluar y, si ya tiene evaluación, su código.
 */
export async function objetivoEvaluacion(vis, params) {
  const [hoy] = await consultar(`SELECT to_char(${HOY}, 'YYYY-MM-DD') AS hoy`);
  if (params.get('recorrido')) {
    const r = await obtenerRecorrido(vis, params.get('recorrido'));
    return {
      tipo: 'recorrido', clave: r.clave, evaluado: r.nombre_ruta,
      lugar: `${r.nombre_municipio}, ${r.nombre_estado}`, inicio: r.inicio, fin: r.fin,
      puede_evaluar: r.estado === 'completado' && !r.cod_resena,
      motivo: r.estado !== 'completado' ? 'Solo se puede evaluar un recorrido completado (Restricción 27)'
        : r.cod_resena ? 'Este recorrido ya fue evaluado (Restricción 32)' : null,
      cod_resena: r.cod_resena, hoy: hoy.hoy,
    };
  }
  if (params.get('visita')) {
    const v = await obtenerVisita(vis, params.get('visita'));
    return {
      tipo: 'visita', clave: v.clave, evaluado: v.nombre_hito,
      lugar: `${v.nombre_parroquia}, ${v.nombre_municipio}, ${v.nombre_estado}`, fecha: v.fecha,
      puede_evaluar: !v.cod_resena,
      motivo: v.cod_resena ? 'Esta visita ya fue evaluada (Restricción 32)' : null,
      cod_resena: v.cod_resena, hoy: hoy.hoy,
    };
  }
  throw invalido('Indique el recorrido o la visita que quiere evaluar');
}

function datosEvaluacion(datos) {
  return {
    calificacion: escala(datos.calificacion, 'Calificación'),
    seguridad: escala(datos.indice_seguridad, 'Índice de seguridad percibida'),
    opinion: texto(datos.opinion, 'Opinión', { max: 2000 }),
  };
}

/** Evaluar un recorrido completado o una visita (V-06). La fecha de emisión es hoy. */
export async function crearEvaluacion(vis, datos) {
  const { calificacion, seguridad, opinion } = datosEvaluacion(datos);
  const rec = fechaHora(datos.recorrido, 'Recorrido', { opcional: true });
  const visita = fechaHora(datos.visita, 'Visita', { opcional: true });
  if (!rec === !visita) throw invalido('Se evalúa un recorrido o una visita, no los dos (Restricción 26)');

  const [fila] = await conMensajes(() => consultar(
    `INSERT INTO evaluacion (calificacion, indice_seguridad, fecha_emision, opinion,
                             tipo_doc_rec, num_doc_rec, fecha_hora_ini_rec,
                             tipo_doc_vis, num_doc_vis, fecha_hora_vis)
     VALUES ($1, $2, ${HOY}, $3, $4, $5, $6, $7, $8, $9)
     RETURNING cod_resena`,
    [calificacion, seguridad, opinion,
     rec ? vis.tipo_doc : null, rec ? vis.num_doc : null, rec,
     visita ? vis.tipo_doc : null, visita ? vis.num_doc : null, visita]));
  return obtenerEvaluacion(vis, fila.cod_resena);
}

/** Editar calificación, seguridad y opinión (V-13). Lo evaluado y la fecha de emisión no cambian. */
export async function editarEvaluacion(vis, id, datos) {
  const actual = await obtenerEvaluacion(vis, id);
  const { calificacion, seguridad, opinion } = datosEvaluacion(datos);
  await conMensajes(() => ejecutar(
    `UPDATE evaluacion SET calificacion = $2, indice_seguridad = $3, opinion = $4 WHERE cod_resena = $1`,
    [actual.cod_resena, calificacion, seguridad, opinion]));
  return obtenerEvaluacion(vis, actual.cod_resena);
}

export async function eliminarEvaluacion(vis, id) {
  const actual = await obtenerEvaluacion(vis, id);
  await conMensajes(() => ejecutar('DELETE FROM evaluacion WHERE cod_resena = $1', [actual.cod_resena]));
  return { eliminada: actual.cod_resena };
}
