// Autor: Samuel Sangroni (C.I. 30.849.206)
// Validación de sesión y roles para las rutas de API del Bloque 2.
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';

export async function exigirSesion() {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  return sesion;
}

export async function exigirRoles(rolesPermitidos, mensaje = 'No tiene permisos para realizar esta operación') {
  const sesion = await exigirSesion();
  if (!rolesPermitidos.includes(sesion.rol)) {
    throw new ErrorApi(mensaje, 403);
  }
  return sesion;
}

export function exigirInstitucion() {
  return exigirRoles(
    ['institucion', 'administrador'],
    'Solo una institución o el administrador puede gestionar este módulo',
  );
}