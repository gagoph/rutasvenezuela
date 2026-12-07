// Autor: Samuel Sangroni (C.I. 30.849.206) — Catálogos y cupos disponibles para compra de credenciales
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion } from '@/modulos/territorio/permisos';
import { obtenerOpcionesCompra } from '@/modulos/comercial/consultas';

export function GET(request) {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    return obtenerOpcionesCompra(sesion, request.nextUrl.searchParams);
  });
}