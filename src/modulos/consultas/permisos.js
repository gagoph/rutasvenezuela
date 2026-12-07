// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: consultas. Quién puede usar CON-01 (ficha de hito) y CON-02 (rutas por región y categoría).
// Son consultas públicas: las usa cualquier actor con sesión, también el administrador.
// Sin sesión no (la base tampoco deja: rol_anonimo no puede ejecutar fn_ficha_hito ni
// fn_rutas_por_region, 08_seguridad_hector.sql). Esta revisión hace falta igual porque mientras
// se desarrolla la app puede entrar con el usuario postgres, que no cambia de rol.
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';

/** Lanza 401 si no hay sesión. Devuelve la sesión. */
export async function exigirSesion() {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  return sesion;
}
