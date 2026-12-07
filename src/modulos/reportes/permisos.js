// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: reportes de Héctor. Quién ve cada reporte.
//   REP-04 (G-02) desempeño y contrataciones del guía: el guía (solo el suyo) y el administrador
//            (puede elegir cualquier guía). Solo trae totales: ningún dato personal de visitantes.
//   REP-05 (V-12) hoja de ruta personalizada: solo el visitante, con sus propios datos y credenciales.
//            El administrador no la ve (datos personales, igual que recorridos y evaluaciones).
// La base también lo cumple (08_seguridad_hector.sql): fn_reporte_desempeno_guia solo para rol_guia y
// rol_admin; fn_hoja_de_ruta solo para rol_visitante. Esta revisión hace falta igual porque la app
// siempre manda el documento o el RTN de la sesión, nunca uno que escriba el usuario.
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';
import { consultar } from '@/lib/db';

/**
 * REP-04: lanza 401 sin sesión y 403 si no es guía ni administrador.
 * Devuelve { sesion, propio }: propio = { num_rtn, cod_licencia } del guía de la sesión (null si es administrador).
 */
export async function exigirGuiaOAdministrador() {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (sesion.rol === 'administrador') return { sesion, propio: null };
  if (sesion.rol !== 'guia') {
    throw new ErrorApi('El reporte de desempeño solo lo ven el guía y el administrador', 403);
  }
  const [fila] = await consultar('SELECT num_rtn, cod_licencia FROM guia WHERE id_usuario = $1', [sesion.id]);
  if (!fila) throw new ErrorApi('No se encontraron los datos del guía de esta sesión', 403);
  return { sesion, propio: fila };
}

/** REP-05: lanza 401 sin sesión y 403 si no es visitante. Devuelve { sesion, tipo_doc, num_doc }. */
export async function exigirVisitante() {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (sesion.rol !== 'visitante') {
    throw new ErrorApi('La hoja de ruta personalizada solo la ve el visitante: tiene sus datos personales y sus credenciales', 403);
  }
  const [fila] = await consultar(
    'SELECT tipo_documento, num_documento FROM visitante WHERE id_usuario = $1', [sesion.id]);
  if (!fila) throw new ErrorApi('No se encontraron los datos del visitante de esta sesión', 403);
  return { sesion, tipo_doc: fila.tipo_documento, num_doc: fila.num_documento };
}
