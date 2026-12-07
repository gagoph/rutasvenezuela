// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: reportes de Héctor. Funciones que llaman a la base (solo del lado del servidor), con parámetros $1, $2...
//
// REP-04 (G-02): desempeño y contrataciones del guía → fn_reporte_desempeno_guia (07, paso 11)
// REP-05 (V-12): hoja de ruta personalizada          → fn_hoja_de_ruta (07, paso 12)
// Los cálculos están en la base; aquí se valida lo que llega y se arman las listas de los filtros.
import { ejecutar, consultar } from '@/lib/db';
import { invalido, noEncontrado } from '@/lib/api';
import { rutaDeClave } from '@/modulos/rutas/clave';

// =====================================================================
// REP-04: desempeño y contrataciones del guía
// =====================================================================

/** "2026-11" → "2026-11"; vacío → null. Cualquier otra cosa es inválida. */
function leerMes(valor) {
  const v = (valor ?? '').trim();
  if (!v) return null;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) throw invalido('El mes debe tener la forma AAAA-MM');
  return v;
}

/** Mes actual en Venezuela ("AAAA-MM"). */
function mesActual() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit' })
    .format(new Date()).slice(0, 7);
}

async function llamarDesempeno(rtn, licencia, mes) {
  const { rows } = await ejecutar('SELECT fn_reporte_desempeno_guia($1, $2, $3::DATE) AS reporte',
    [rtn, licencia, mes ? `${mes}-01` : null]);
  return rows[0]?.reporte ?? null;
}

/**
 * Reporte del guía para el mes pedido (?mes=AAAA-MM). El guía siempre ve el suyo; el administrador
 * elige con ?guia=rtn|licencia (si no, el primero de la lista) y recibe además la lista de guías.
 * Sin ?mes: el mes actual; si ese mes no tuvo actividad, el último mes con actividad que no sea futuro.
 */
export async function desempenoGuia(params, { propio }) {
  const mes = leerMes(params.get('mes'));
  let guias = null;
  let guia = propio;

  if (!propio) {
    guias = await consultar(
      'SELECT num_rtn, cod_licencia, nombres, apellidos FROM guia ORDER BY apellidos, nombres');
    const pedido = (params.get('guia') ?? '').trim();
    if (pedido) {
      const [num_rtn, cod_licencia] = pedido.split('|');
      if (!num_rtn || !cod_licencia) throw invalido('El guía debe ir como RTN|licencia');
      guia = { num_rtn, cod_licencia };
    } else {
      guia = guias[0];
    }
    if (!guia) throw noEncontrado('No hay guías registrados');
  }

  let reporte = await llamarDesempeno(guia.num_rtn, guia.cod_licencia, mes);
  if (!reporte) throw noEncontrado('No existe un guía con ese RTN y esa licencia');

  if (!mes && reporte.indicadores.grupos === 0 && reporte.indicadores.credenciales_validadas === 0) {
    const anterior = reporte.meses.find((m) => m <= mesActual());
    if (anterior) reporte = await llamarDesempeno(guia.num_rtn, guia.cod_licencia, anterior);
  }

  return { reporte, mes_actual: mesActual(), guias };
}

// =====================================================================
// REP-05: hoja de ruta personalizada
// =====================================================================

/**
 * Rutas que el visitante puede elegir: todas las fijas y sus propias dinámicas. Primero las que
 * recorrió o para las que tiene credenciales (con_actividad), después las demás.
 */
function rutasDelVisitante(tipoDoc, numDoc) {
  return consultar(`
    SELECT r.nombre_estado, r.nombre_municipio, r.nombre_ruta,
           CASE WHEN d.nombre_ruta IS NULL THEN 'fija' ELSE 'dinámica' END AS tipo,
           (EXISTS (SELECT 1 FROM recorrido rc
                    WHERE (rc.tipo_documento, rc.num_documento) = ($1, $2)
                      AND (rc.nombre_estado, rc.nombre_municipio, rc.nombre_ruta)
                        = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta))
            OR EXISTS (SELECT 1 FROM credencial c
                       JOIN experiencia e ON (e.titulo, e.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
                       WHERE (c.tipo_doc_adq, c.num_doc_adq) = ($1, $2) AND c.estado <> 'cancelado'
                         AND (e.estado_ruta, e.municipio_ruta, e.nombre_ruta)
                           = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta))
            OR EXISTS (SELECT 1 FROM credencial c
                       JOIN paso_ruta p
                         ON (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
                          = (c.estado_hito, c.municipio_hito, c.parroquia_hito, c.nombre_hito)
                       WHERE (c.tipo_doc_adq, c.num_doc_adq) = ($1, $2) AND c.estado <> 'cancelado'
                         AND (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                           = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta))) AS con_actividad
    FROM ruta r
    LEFT JOIN dinamica d
           ON (d.nombre_estado, d.nombre_municipio, d.nombre_ruta)
            = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
    WHERE d.nombre_ruta IS NULL OR (d.tipo_doc_creador, d.num_doc_creador) = ($1, $2)
    ORDER BY con_actividad DESC, r.nombre_ruta, r.nombre_estado, r.nombre_municipio`, [tipoDoc, numDoc]);
}

/**
 * { rutas, hoja }. ?ruta=estado|municipio|nombre (la clave de modulos/rutas/clave.js).
 * Sin ?ruta: la primera ruta con actividad del visitante; si no tiene ninguna, hoja = null.
 */
export async function hojaDeRuta(params, { tipo_doc, num_doc }) {
  const rutas = await rutasDelVisitante(tipo_doc, num_doc);

  let ruta = null;
  const pedida = (params.get('ruta') ?? '').trim();
  if (pedida) {
    ruta = rutaDeClave(pedida);
    if (!ruta) throw invalido('La ruta debe ir como estado|municipio|nombre');
  } else {
    ruta = rutas.find((r) => r.con_actividad) ?? null;
  }
  if (!ruta) return { rutas, hoja: null };

  const { rows } = await ejecutar('SELECT fn_hoja_de_ruta($1, $2, $3, $4, $5) AS hoja',
    [tipo_doc, num_doc, ruta.nombre_estado, ruta.nombre_municipio, ruta.nombre_ruta]);
  if (!rows[0]?.hoja) throw noEncontrado('No existe esa ruta');
  return { rutas, hoja: rows[0].hoja };
}
