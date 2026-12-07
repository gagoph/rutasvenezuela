// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: recorridos. Mensajes en español para las restricciones de RECORRIDO, VISITA y EVALUACION.
// Los RAISE EXCEPTION de los triggers (07, pasos 3 y 8) ya traen su mensaje; lib/api.js los muestra tal cual.
import { ErrorApi } from '@/lib/api';

const MENSAJES = {
  // CHECK (error 23514)
  ck_recorrido_fechas: 'El fin del recorrido debe ser posterior a su inicio (Restricción 25)',
  ck_evaluacion_calificacion: 'La calificación debe estar entre 1 y 5 (Restricción 11)',
  ck_evaluacion_indice_seguridad: 'El índice de seguridad percibida debe estar entre 1 y 5 (Restricción 11)',
  ck_evaluacion_recorrido_o_visita: 'La evaluación es de un recorrido o de una visita, nunca de los dos (Restricción 26)',
  // Llaves repetidas (23505)
  pk_recorrido: 'Ya tienes un recorrido que comenzó en esa fecha y hora',
  pk_visita: 'Ya tienes una visita registrada en esa fecha y hora',
  uq_evaluacion_recorrido: 'Este recorrido ya fue evaluado: solo se evalúa una vez (Restricción 32)',
  uq_evaluacion_visita: 'Esta visita ya fue evaluada: solo se evalúa una vez (Restricción 32)',
  // Llaves foráneas (23503, al insertar)
  fk_recorrido_ruta: 'La ruta seleccionada no existe',
  fk_visita_hito: 'El hito seleccionado no existe',
  fk_evaluacion_recorrido: 'No tienes un recorrido que haya comenzado en esa fecha y hora',
  fk_evaluacion_visita: 'No tienes una visita registrada en esa fecha y hora',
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
