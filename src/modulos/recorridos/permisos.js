// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: recorridos. Quién puede hacer qué (CRUD-14: V-05, V-06 y V-13).
// Solo el visitante, y solo con sus propios recorridos, visitas y evaluaciones: son datos
// personales. Ni el administrador los ve (decisión del 6 dic). Las evaluaciones públicas se
// ven en el detalle de ruta y en la ficha de hito.
// La base también lo cumple (08_seguridad_hector.sql): rol_visitante es el único con
// permisos sobre recorrido y visita, y el único que escribe en evaluacion.
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';
import { consultar } from '@/lib/db';

/** Lanza 401 sin sesión y 403 si no es visitante. Devuelve { sesion, tipo_doc, num_doc }. */
export async function exigirVisitante() {
  const sesion = await leerSesion();
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);
  if (sesion.rol !== 'visitante') {
    throw new ErrorApi('Solo el visitante puede ver y registrar sus recorridos, visitas y evaluaciones', 403);
  }
  const [fila] = await consultar(
    'SELECT tipo_documento, num_documento FROM visitante WHERE id_usuario = $1', [sesion.id]);
  if (!fila) throw new ErrorApi('No se encontraron los datos del visitante de esta sesión', 403);
  return { sesion, tipo_doc: fila.tipo_documento, num_doc: fila.num_documento };
}
