// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-15: Credenciales (listar y emitir)
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion } from '@/modulos/territorio/permisos';
import { listarCredenciales, emitirCredencial } from '@/modulos/comercial/consultas';

export function GET(request) {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    return listarCredenciales(sesion, request.nextUrl.searchParams);
  });
}

export function POST(request) {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    return emitirCredencial(sesion, await cuerpo(request));
  }, 201);
}