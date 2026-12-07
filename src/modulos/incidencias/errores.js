// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: incidencias. Mensajes en español para las restricciones de INCIDENCIA y PRORROGA.
// Los RAISE EXCEPTION de los procedimientos (07) ya traen su mensaje; lib/api.js los muestra tal cual.
import { ErrorApi } from '@/lib/api';

const MENSAJES = {
  // CHECK (error 23514)
  ck_incidencia_estado: 'El estado debe ser preliminar, activo o resuelto (Restricción 9)',
  ck_incidencia_severidad: 'La severidad debe ser bajo, medio o crítico (Restricción 10)',
  ck_incidencia_fecha_estimada: 'La fecha estimada de resolución no puede ser anterior al día de detección (Restricción 17)',
  ck_incidencia_afecta_hito_o_tramo: 'La incidencia debe afectar exactamente a un hito o a un tramo (Restricción 19)',
  ck_incidencia_un_reportante: 'La incidencia la reporta exactamente un visitante, un guía o una institución (Restricción 20)',
  ck_incidencia_preliminar: 'Solo queda preliminar si la reportó un visitante o un guía y no está confirmada (Restricción 21)',
  ck_incidencia_resuelto: 'Solo está resuelta si una institución la cerró (Restricción 22)',
  ck_incidencia_fecha_conf: 'La confirmación no puede ser anterior a la detección (Restricción 23)',
  ck_incidencia_fecha_cier: 'El cierre no puede ser anterior a la detección (Restricción 23)',
  ck_incidencia_conf_antes_cier: 'El cierre no puede ser anterior a la confirmación (Restricción 23)',
  ck_incidencia_confirma_completo: 'La confirmación necesita la institución y la fecha (Restricción 31)',
  ck_incidencia_cierra_completo: 'El cierre necesita la institución y la fecha (Restricción 31)',
  // Llaves (23505 y 23503)
  pk_prorroga_incidencia: 'Ya existe una prórroga con esa fecha para esta incidencia',
  fk_incidencia_hito: 'El hito seleccionado no existe',
  fk_incidencia_tramo: 'El tramo seleccionado no existe',
  fk_incidencia_institucion_conf: 'La institución que confirma no existe',
  fk_incidencia_institucion_cier: 'La institución que cierra no existe',
};

export function traducirError(e) {
  const mensaje = MENSAJES[e?.constraint];
  if (mensaje && e.code === '23514') return new ErrorApi(mensaje, 400);
  if (mensaje && e.code === '23505') return new ErrorApi(mensaje, 409);
  if (mensaje && e.code === '23503' && !/update or delete/.test(e.message)) return new ErrorApi(mensaje, 400);
  return e; // los demás los traduce describirError() de lib/api.js
}

/** Ejecuta el trabajo y, si la base lo rechaza, lanza el error ya traducido. */
export async function conMensajes(trabajo) {
  try {
    return await trabajo();
  } catch (e) {
    throw traducirError(e);
  }
}
