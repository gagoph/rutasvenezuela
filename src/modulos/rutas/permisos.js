// Autor: Andrés Castellanos (C.I. 30.990.283)
// Validación de sesión, roles y propiedad para los módulos de rutas, vialidad y reportes de Andrés.
import { ErrorApi, noEncontrado } from '@/lib/api';
import { consultar } from '@/lib/pg';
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
    'Solo las instituciones y el administrador pueden gestionar este módulo',
  );
}

/** Obtiene (tipo_documento, num_documento) del visitante autenticado desde su id_usuario. */
export async function llaveVisitante(sesion) {
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  const { rows } = await consultar(
    'SELECT tipo_documento, num_documento FROM visitante WHERE id_usuario = $1',
    [sesion.id],
  );
  if (!rows[0]) {
    throw new ErrorApi(
      'La cuenta de esta sesión ya no existe en la base de datos. Cierra sesión e inicia sesión de nuevo.',
      401,
    );
  }
  return rows[0];
}

/** Obtiene (rif, razon_social) del comercio autenticado desde su id_usuario. */
export async function rifComercio(sesion) {
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  const { rows } = await consultar(
    'SELECT rif, razon_social FROM comercio WHERE id_usuario = $1',
    [sesion.id],
  );
  if (!rows[0]) {
    throw new ErrorApi(
      'La cuenta de comercio de esta sesión ya no existe en la base de datos. Cierra sesión e inicia sesión de nuevo.',
      401,
    );
  }
  return rows[0];
}

/**
 * Indica si la sesión puede editar/eliminar la ruta dada:
 * - administrador: cualquier ruta;
 * - institucion: solo rutas fijas;
 * - visitante: solo las rutas dinámicas que él mismo creó.
 */
export async function puedeGestionarRuta(clave, sesion) {
  if (!sesion || !clave) return false;
  if (sesion.rol === 'administrador') return true;

  const args = [clave.nombre_estado, clave.nombre_municipio, clave.nombre_ruta];
  if (sesion.rol === 'institucion') {
    const { rowCount } = await consultar(
      'SELECT 1 FROM fija WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)',
      args,
    );
    return rowCount > 0;
  }

  if (sesion.rol === 'visitante') {
    const { rowCount } = await consultar(
      `SELECT 1
         FROM dinamica d
         JOIN visitante v
           ON (v.tipo_documento, v.num_documento) = (d.tipo_doc_creador, d.num_doc_creador)
        WHERE (d.nombre_estado, d.nombre_municipio, d.nombre_ruta) = ($1, $2, $3)
          AND v.id_usuario = $4`,
      [...args, sesion.id],
    );
    return rowCount > 0;
  }

  return false;
}

/** Valida existencia de la ruta y permiso de edición/eliminación para rutas de API. */
export async function exigirGestionRuta(clave) {
  const sesion = await exigirSesion();
  const { rowCount } = await consultar(
    'SELECT 1 FROM ruta WHERE (nombre_estado, nombre_municipio, nombre_ruta) = ($1, $2, $3)',
    [clave.nombre_estado, clave.nombre_municipio, clave.nombre_ruta],
  );
  if (!rowCount) throw noEncontrado('La ruta no existe');
  const puede = await puedeGestionarRuta(clave, sesion);
  if (!puede) {
    throw new ErrorApi(
      'Solo la institución (para rutas fijas), el visitante creador (para rutas dinámicas) o el administrador pueden modificar esta ruta',
      403,
    );
  }
  return sesion;
}
