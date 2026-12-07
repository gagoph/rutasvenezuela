// Autor: Samuel Sangroni (C.I. 30.849.206) — Catálogos para formulario de experiencias
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion } from '@/modulos/territorio/permisos';
import { obtenerOpcionesExperiencia } from '@/modulos/comercial/experiencias';

export function GET() {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    return obtenerOpcionesExperiencia(sesion);
  });
}