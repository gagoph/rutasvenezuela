// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: actores. Quién puede usar la gestión de actores (A-01, CRUD-08 a 11).
// Solo el administrador crea, edita y elimina actores. En la base esto también se cumple:
// solo rol_admin tiene INSERT y DELETE sobre visitante, guia, comercio e institucion (08).
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';

/** Lanza 401 sin sesión y 403 si la sesión no es del administrador. */
export async function exigirAdmin() {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (sesion.rol !== 'administrador') {
    throw new ErrorApi('Solo el administrador puede gestionar actores', 403);
  }
  return sesion;
}

/**
 * Sugerencias de los formularios (idiomas y especialidades, categorías comerciales): las usa el
 * administrador en A-01 y también el propio guía o comercio en "Mi perfil" (G-01, C-01).
 * Son datos públicos (rol_consulta ya puede leerlos). Lanza 401 sin sesión y 403 a los demás.
 */
export async function exigirAdminO(rol) {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (sesion.rol !== 'administrador' && sesion.rol !== rol) {
    throw new ErrorApi('Estas sugerencias no son para su tipo de usuario', 403);
  }
  return sesion;
}
