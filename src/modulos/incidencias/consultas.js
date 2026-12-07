// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: incidencias. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
//
// CRUD-13 (I-08 bandeja, I-09 detalle, V-09 reportar) y FVA-02 (aviso por correo).
// Los cambios de estado los hacen los procedimientos de 07_logica_hector.sql (paso 7):
//   fn_registrar_incidencia, sp_confirmar_incidencia, sp_descartar_incidencia,
//   sp_registrar_prorroga, sp_cerrar_incidencia, fn_credenciales_afectadas, fn_tramos_alternos.
// Las fechas se devuelven como texto (to_char) para que no cambien con la zona horaria de Node.
import { consultar, ejecutar } from '@/lib/db';
import { listar } from '@/lib/listado';
import { ErrorApi, invalido, noEncontrado, numero, texto } from '@/lib/api';
import { conMensajes } from './errores';

export const ESTADOS = ['preliminar', 'activo', 'resuelto'];
export const SEVERIDADES = ['bajo', 'medio', 'crítico'];

// ---------- validación ----------

function fecha(v, nombre) {
  const t = texto(v, nombre, { max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw invalido(`El campo "${nombre}" debe tener formato AAAA-MM-DD`);
  return t;
}

function fechaHora(v, nombre) {
  const t = texto(v, nombre, { max: 19 }).replace('T', ' ');
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(t)) {
    throw invalido(`El campo "${nombre}" debe tener fecha y hora (AAAA-MM-DD HH:MM)`);
  }
  return t;
}

function severidad(v, { opcional = false } = {}) {
  if (opcional && (v === undefined || v === null || v === '')) return null;
  const s = texto(v, 'Severidad', { max: 10 });
  if (!SEVERIDADES.includes(s)) throw invalido('La severidad debe ser bajo, medio o crítico (Restricción 10)');
  return s;
}

const numReporte = (v) => numero(v, 'N.º de reporte', { entero: true, min: 1 });

// ---------- quién es el actor con sesión ----------

/** Identificadores del actor con sesión, para guardarlo como reportante (R20). */
async function reportanteDe(sesion) {
  const consultas = {
    visitante: 'SELECT tipo_documento, num_documento FROM visitante WHERE id_usuario = $1',
    guia: 'SELECT num_rtn, cod_licencia FROM guia WHERE id_usuario = $1',
    institucion: 'SELECT rif FROM institucion WHERE id_usuario = $1',
  };
  const [fila] = await consultar(consultas[sesion.rol], [sesion.id]);
  if (!fila) throw new ErrorApi('No se encontraron los datos del actor de esta sesión', 403);
  return {
    tipo_doc: fila.tipo_documento ?? null, num_doc: fila.num_documento ?? null,
    rtn: fila.num_rtn ?? null, licencia: fila.cod_licencia ?? null,
    rif: fila.rif ?? null,
  };
}

/** RIF de la institución con sesión (confirma o cierra con su RIF, R31). */
export async function rifDeInstitucion(sesion) {
  return (await reportanteDe(sesion)).rif;
}

// ---------- listado (I-08) ----------

// Una fila por incidencia con los datos ya calculados; así se puede buscar y ordenar por ellos.
const VISTA_BANDEJA = `(
  SELECT i.num_reporte, i.estado, i.severidad, i.narrativa,
         CASE i.severidad WHEN 'bajo' THEN 1 WHEN 'medio' THEN 2 ELSE 3 END AS severidad_n,
         CASE WHEN i.nombre_hito IS NOT NULL THEN 'hito' ELSE 'tramo' END AS tipo_afecta,
         COALESCE(i.nombre_hito, COALESCE(v.nombre, 'Vía ' || i.cod_via) || ' · Tramo ' || i.num_tramo) AS afecta,
         CASE WHEN i.num_doc_rep IS NOT NULL THEN 'visitante'
              WHEN i.rtn_rep IS NOT NULL THEN 'guía' ELSE 'institución' END AS tipo_reportante,
         COALESCE(i.num_doc_rep, i.rtn_rep || ' / ' || i.licencia_rep, i.rif_inst_rep) AS reportante,
         i.fecha_hora_deteccion,
         to_char(i.fecha_hora_deteccion, 'YYYY-MM-DD HH24:MI') AS deteccion,
         fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion) AS limite,
         to_char(fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion), 'YYYY-MM-DD') AS fecha_limite,
         (SELECT count(*)::int FROM prorroga_incidencia p WHERE p.num_reporte = i.num_reporte) AS prorrogas,
         (i.estado = 'activo' AND fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion)
                                  < (now() AT TIME ZONE 'America/Caracas')::date) AS vencida
  FROM incidencia i LEFT JOIN via v ON v.cod_via = i.cod_via
) b`;

export async function listarIncidencias(params) {
  const estado = params.get('estado');
  const sev = params.get('severidad');
  const filtros = [];
  if (ESTADOS.includes(estado)) filtros.push({ sql: 'estado = ?', valor: estado });
  if (SEVERIDADES.includes(sev)) filtros.push({ sql: 'severidad = ?', valor: sev });
  if (params.get('vencidas') === '1') filtros.push({ sql: 'vencida' });

  const [resultado, [conteo]] = await Promise.all([
    listar(ejecutar, {
      select: `num_reporte, estado, severidad, tipo_afecta, afecta, tipo_reportante, reportante,
               deteccion, fecha_limite, prorrogas, vencida`,
      from: VISTA_BANDEJA,
      columnasBuscar: ['num_reporte', 'afecta', 'reportante', 'narrativa', 'tipo_reportante'],
      columnasOrden: {
        num_reporte: 'num_reporte', afecta: 'afecta', reportante: 'reportante',
        deteccion: 'fecha_hora_deteccion', fecha_limite: 'limite', severidad: 'severidad_n',
        estado: 'estado', prorrogas: 'prorrogas',
      },
      ordenDefecto: 'fecha_hora_deteccion',
      filtros,
    }, params),
    // Cantidad por pestaña (no depende de la búsqueda)
    consultar(`SELECT count(*) FILTER (WHERE estado = 'preliminar')::int AS preliminar,
                      count(*) FILTER (WHERE estado = 'activo')::int     AS activo,
                      count(*) FILTER (WHERE estado = 'resuelto')::int   AS resuelto,
                      count(*) FILTER (WHERE vencida)::int               AS vencidas
               FROM ${VISTA_BANDEJA}`),
  ]);
  return { ...resultado, conteo };
}

// ---------- detalle (I-09) ----------

export async function obtenerIncidencia(id) {
  const num = numReporte(id);
  const [inc] = await consultar(
    `SELECT b.num_reporte, b.estado, b.severidad, b.narrativa, b.tipo_afecta, b.afecta,
            b.tipo_reportante, b.reportante, b.deteccion, b.fecha_limite, b.prorrogas, b.vencida,
            to_char(i.fecha_estimada_resolucion, 'YYYY-MM-DD') AS fecha_estimada,
            i.estado_hito, i.municipio_hito, i.parroquia_hito, i.nombre_hito, i.cod_via, i.num_tramo,
            COALESCE(vi.nombres || ' ' || vi.apellidos, g.nombres || ' ' || g.apellidos,
                     ir.denominacion_oficial) AS nombre_reportante,
            i.rif_inst_conf, ic.denominacion_oficial AS institucion_conf,
            to_char(i.fecha_hora_conf, 'YYYY-MM-DD HH24:MI') AS fecha_conf,
            i.rif_inst_cier, ici.denominacion_oficial AS institucion_cier,
            to_char(i.fecha_hora_cier, 'YYYY-MM-DD HH24:MI') AS fecha_cier
     FROM ${VISTA_BANDEJA}
     JOIN incidencia i ON i.num_reporte = b.num_reporte
     LEFT JOIN visitante vi ON (vi.tipo_documento, vi.num_documento) = (i.tipo_doc_rep, i.num_doc_rep)
     LEFT JOIN guia g ON (g.num_rtn, g.cod_licencia) = (i.rtn_rep, i.licencia_rep)
     LEFT JOIN institucion ir ON ir.rif = i.rif_inst_rep
     LEFT JOIN institucion ic ON ic.rif = i.rif_inst_conf
     LEFT JOIN institucion ici ON ici.rif = i.rif_inst_cier
     WHERE b.num_reporte = $1`, [num]);
  if (!inc) throw noEncontrado(`No existe la incidencia ${num}`);

  inc.historial_prorrogas = await consultar(
    `SELECT to_char(nueva_fecha, 'YYYY-MM-DD') AS nueva_fecha, justificacion
     FROM prorroga_incidencia WHERE num_reporte = $1 ORDER BY nueva_fecha`, [num]);
  return inc;
}

// ---------- registrar (V-09 e I-08) ----------

export async function registrarIncidencia(sesion, datos) {
  const rep = await reportanteDe(sesion);
  const deteccion = fechaHora(datos.fecha_hora_deteccion, 'Fecha y hora de detección');
  const estimada = fecha(datos.fecha_estimada_resolucion, 'Fecha estimada de resolución');
  const narrativa = texto(datos.narrativa, 'Narrativa del evento', { max: 2000 });
  const sev = severidad(datos.severidad);
  // R17 se revisa aquí para dar su mensaje: en la base, el trigger de R24 se ejecuta antes que el CHECK
  if (estimada < deteccion.slice(0, 10)) {
    throw invalido('La fecha estimada de resolución no puede ser anterior al día de detección (Restricción 17)');
  }

  // Exactamente uno: un hito o un tramo (R19). Se valida aquí para dar un mensaje claro.
  let hito = [null, null, null, null];
  let tramo = [null, null];
  if (datos.afecta === 'hito') {
    hito = [
      texto(datos.estado_hito, 'Hito (estado)'), texto(datos.municipio_hito, 'Hito (municipio)'),
      texto(datos.parroquia_hito, 'Hito (parroquia)'), texto(datos.nombre_hito, 'Hito'),
    ];
  } else if (datos.afecta === 'tramo') {
    tramo = [
      numero(datos.cod_via, 'Vía', { entero: true, min: 1 }),
      numero(datos.num_tramo, 'Tramo', { entero: true, min: 1 }),
    ];
  } else {
    throw invalido('Indique qué está afectado: un hito o un tramo de vía (Restricción 19)');
  }

  const [fila] = await conMensajes(() => consultar(
    `SELECT fn_registrar_incidencia($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) AS num_reporte`,
    [deteccion, estimada, narrativa, sev, ...hito, ...tramo,
     rep.tipo_doc, rep.num_doc, rep.rtn, rep.licencia, rep.rif]));
  // Respuesta corta, sin los datos del reportante: obtenerIncidencia une con visitante, que el
  // guía no puede leer (08). La pantalla solo muestra número, estado, lo afectado, severidad y fecha.
  const [registrada] = await consultar(
    `SELECT num_reporte, estado, severidad, tipo_afecta, afecta, fecha_limite
     FROM ${VISTA_BANDEJA} WHERE b.num_reporte = $1`, [fila.num_reporte]);
  return registrada;
}

// ---------- acciones de la institución (I-09) ----------

export async function confirmarIncidencia(sesion, id, datos) {
  const num = numReporte(id);
  const rif = await rifDeInstitucion(sesion);
  const sev = severidad(datos.severidad, { opcional: true });
  const nuevaFecha = datos.fecha_estimada_resolucion
    ? fecha(datos.fecha_estimada_resolucion, 'Fecha estimada de resolución') : null;
  await conMensajes(() => ejecutar('CALL sp_confirmar_incidencia($1, $2, $3, $4)', [num, rif, sev, nuevaFecha]));
  return obtenerIncidencia(num);
}

export async function descartarIncidencia(id) {
  const num = numReporte(id);
  await conMensajes(() => ejecutar('CALL sp_descartar_incidencia($1)', [num]));
  return { descartada: num };
}

export async function registrarProrroga(id, datos) {
  const num = numReporte(id);
  const nueva = fecha(datos.nueva_fecha, 'Nueva fecha');
  const justificacion = texto(datos.justificacion, 'Justificación', { max: 2000 });
  await conMensajes(() => ejecutar('CALL sp_registrar_prorroga($1, $2, $3)', [num, nueva, justificacion]));
  return obtenerIncidencia(num);
}

export async function cerrarIncidencia(sesion, id) {
  const num = numReporte(id);
  const rif = await rifDeInstitucion(sesion);
  await conMensajes(() => ejecutar('CALL sp_cerrar_incidencia($1, $2)', [num, rif]));
  return obtenerIncidencia(num);
}

// ---------- FVA-02: aviso por correo ----------

const dma = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
// "incidencia crítica", no "incidencia crítico"
const SEVERIDAD_FEMENINO = { bajo: 'baja', medio: 'media', crítico: 'crítica' };

/**
 * Destinatarios y texto del aviso de una incidencia activa. El correo se envía desde el
 * programa de correo del usuario (enlace mailto con los visitantes en copia oculta).
 */
export async function avisoIncidencia(id) {
  const inc = await obtenerIncidencia(id);
  const [afectadas, alternos] = await Promise.all([
    consultar(`SELECT cod_verificacion, to_char(fecha_hora_programada, 'YYYY-MM-DD HH24:MI') AS programada,
                      tipo_documento, num_documento, visitante, correo, reserva
               FROM fn_credenciales_afectadas($1)`, [inc.num_reporte]),
    consultar('SELECT nombre_hito, cod_via, nombre_via, num_tramo FROM fn_tramos_alternos($1)', [inc.num_reporte]),
  ]);

  // Un destinatario por correo, con todas sus credenciales afectadas
  const porCorreo = new Map();
  for (const c of afectadas) {
    if (!porCorreo.has(c.correo)) porCorreo.set(c.correo, { visitante: c.visitante, correo: c.correo, credenciales: [] });
    porCorreo.get(c.correo).credenciales.push({ cod_verificacion: c.cod_verificacion, programada: c.programada, reserva: c.reserva });
  }
  const destinatarios = [...porCorreo.values()];

  const textoAlternos = alternos
    .map((a) => `${a.nombre_via ?? `Vía ${a.cod_via}`} · Tramo ${a.num_tramo} (acceso a ${a.nombre_hito})`)
    .join('; ');
  const institucion = inc.institucion_conf ?? (inc.tipo_reportante === 'institución' ? inc.nombre_reportante : null);

  const asunto = `Aviso RutasVenezuela: incidencia ${SEVERIDAD_FEMENINO[inc.severidad]} en ${inc.afecta}`;
  const cuerpoCorreo = [
    'Hola:',
    '',
    'Te escribimos porque tienes una credencial programada en RutasVenezuela que puede verse afectada por una incidencia confirmada.',
    '',
    `Afecta a: ${inc.afecta}`,
    `Severidad: ${SEVERIDAD_FEMENINO[inc.severidad]}`,
    `Qué pasó: ${inc.narrativa}`,
    `Resolución estimada: ${dma(inc.fecha_limite)}`,
    ...(textoAlternos ? [`Accesos alternos habilitados: ${textoAlternos}`] : []),
    '',
    'Puedes cancelar tu credencial desde "Mis credenciales" o esperar a la resolución.',
    ...(institucion ? ['', `Institución: ${institucion}`] : []),
  ].join('\n');

  const mailto = destinatarios.length === 0 ? null
    : `mailto:?bcc=${encodeURIComponent(destinatarios.map((d) => d.correo).join(','))}`
      + `&subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpoCorreo)}`;

  return {
    num_reporte: inc.num_reporte,
    estado: inc.estado,
    severidad: inc.severidad,
    destinatarios,
    total_credenciales: afectadas.length,
    alternos,
    asunto,
    cuerpo: cuerpoCorreo,
    mailto,
  };
}
