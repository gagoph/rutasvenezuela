// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: perfil. "Mi perfil" de cada actor: V-11 visitante, G-01 guía, C-01 comercio y el de la
// institución (CRUD-08 a 11 hechos por el propio actor, y CRUD-16 para cambiar la contraseña).
// Cada actor ve y cambia SOLO sus datos: la llave de su registro (documento, RTN + licencia o RIF)
// se busca con el id_usuario de la sesión; nunca se toma de la URL ni del formulario. Así un actor
// no puede editar a otro aunque cambie la petición a mano.
// El administrador no tiene perfil propio: gestiona a todos los actores en A-01.
import { ErrorApi } from '@/lib/api';
import { consultar } from '@/lib/db';
import { leerSesion } from '@/lib/sesion';

export const ROLES_CON_PERFIL = ['visitante', 'guia', 'comercio', 'institucion'];

// Llave del actor a partir de su usuario (R30: cada usuario es de un solo actor)
const LLAVE = {
  visitante: 'SELECT tipo_documento, num_documento FROM visitante WHERE id_usuario = $1',
  guia: 'SELECT num_rtn, cod_licencia FROM guia WHERE id_usuario = $1',
  comercio: 'SELECT rif FROM comercio WHERE id_usuario = $1',
  institucion: 'SELECT rif FROM institucion WHERE id_usuario = $1',
};

/**
 * Lanza 401 sin sesión y 403 si el actor no está en `roles` (o es el administrador).
 * Devuelve { sesion, llave } con la llave del actor de la sesión.
 */
export async function exigirPerfil(roles = ROLES_CON_PERFIL, mensaje = 'Esta opción no es para su tipo de usuario') {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (sesion.rol === 'administrador') {
    throw new ErrorApi('El administrador no tiene perfil propio: gestiona los actores en A-01', 403);
  }
  if (!roles.includes(sesion.rol)) throw new ErrorApi(mensaje, 403);
  const [llave] = await consultar(LLAVE[sesion.rol], [sesion.id]);
  // Por ejemplo, si la cuenta se dio de baja en otra pestaña
  if (!llave) throw new ErrorApi('La cuenta de esta sesión ya no existe. Inicie sesión de nuevo.', 401);
  return { sesion, llave };
}
