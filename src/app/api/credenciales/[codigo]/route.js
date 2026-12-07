// Autor: Samuel Sangroni (C.I. 30.849.206) — Credencial individual (ver y cancelar)
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion } from '@/modulos/territorio/permisos';
import { obtenerCredencial, cancelarCredencial } from '@/modulos/comercial/consultas';

export function GET(_request, { params }) {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    const { codigo } = await params;
    return obtenerCredencial(sesion, decodeURIComponent(codigo));
  });
}

export function PATCH(_request, { params }) {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    const { codigo } = await params;
    return cancelarCredencial(sesion, decodeURIComponent(codigo));
  });
}