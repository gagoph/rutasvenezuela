// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: registro. P-02 Registro de visitante: solo para quien todavía no tiene sesión.
import { ErrorApi } from '@/lib/api';
import { leerSesion } from '@/lib/sesion';

/** Lanza 409 si ya hay una sesión iniciada (de cualquier actor, también del administrador). */
export async function exigirSinSesion() {
  const sesion = await leerSesion();
  if (sesion) {
    throw new ErrorApi('Ya tiene una sesión iniciada. Ciérrela para registrar una cuenta nueva.', 409);
  }
}
