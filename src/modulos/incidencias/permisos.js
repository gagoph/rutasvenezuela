// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: incidencias. Quién puede hacer qué (CRUD-13, I-08, I-09, V-09, FVA-02).
// La base también lo cumple (08_seguridad_hector.sql): reportar lo pueden rol_visitante,
// rol_guia y rol_institucion; confirmar, descartar, prorrogar, cerrar y ver los afectados
// de FVA-02, solo rol_institucion.
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';

export const PUEDEN_REPORTAR = ['visitante', 'guia', 'institucion'];
export const PUEDEN_VER_BANDEJA = ['institucion', 'administrador'];

/** Lanza 401 sin sesión y 403 si el actor no está en la lista. Devuelve la sesión. */
export async function exigirActor(actores, mensaje) {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (!actores.includes(sesion.rol)) throw new ErrorApi(mensaje, 403);
  return sesion;
}

export const exigirReportante = () =>
  exigirActor(PUEDEN_REPORTAR, 'Solo los visitantes, guías e instituciones pueden reportar incidencias');

export const exigirBandeja = () =>
  exigirActor(PUEDEN_VER_BANDEJA, 'Solo las instituciones y el administrador pueden ver la bandeja de incidencias');

export const exigirInstitucion = () =>
  exigirActor(['institucion'], 'Solo una institución puede confirmar, descartar, prorrogar o cerrar incidencias');
