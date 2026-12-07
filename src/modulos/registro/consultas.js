// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: registro. P-02 Registro de visitante (REQ-CRUD-08 hecho por el propio visitante).
// Reutiliza el alta de A-01 (crearVisitante): mismas validaciones y mismas reglas de la base
// (R1, R2, R3, R29, R30 y el cifrado de la contraseña), en una sola transacción.
// Se ejecuta con rol_anonimo, que solo puede INSERTAR en usuario, visitante y
// accesibilidad_visitante (08 sección 5): sin sesión no se puede leer ni cambiar nada más.
import { invalido } from '@/lib/api';
import { crearVisitante } from '@/modulos/actores/consultas';

// Misma regla que el cambio de contraseña de "Mi perfil" (V-11)
function revisarContrasena(v) {
  const c = typeof v === 'string' ? v : '';
  if (c === '') throw invalido('El campo "Contraseña" es obligatorio');
  if (c.length < 8) throw invalido('La contraseña debe tener al menos 8 caracteres.');
  if (c.length > 72) throw invalido('La contraseña puede tener hasta 72 caracteres'); // límite de bcrypt
}

/** Crea la cuenta del visitante y devuelve los datos de su sesión { id, rol, nombre }. */
export async function registrarVisitante(datos) {
  revisarContrasena(datos.contrasena);
  const v = await crearVisitante(datos, { rol: 'rol_anonimo' });
  return { id: v.id_usuario, rol: 'visitante', nombre: v.nombre };
}
