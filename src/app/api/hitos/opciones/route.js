// Autor: Samuel Sangroni (C.I. 30.849.206) — Opciones para formularios de hitos y anclajes
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion } from '@/modulos/territorio/permisos';
import { obtenerOpcionesHito } from '@/modulos/territorio/consultas';

export function GET() {
  return responderBloque2(async () => {
    await exigirSesion();
    return obtenerOpcionesHito();
  });
}