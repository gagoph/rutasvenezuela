// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-05: Puntos de anclaje RA
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirInstitucion } from '@/modulos/territorio/permisos';
import { listarAnclajes, crearAnclaje } from '@/modulos/realidad-aumentada/consultas';

export function GET(request) {
  return responderBloque2(async () => {
    await exigirSesion();
    return listarAnclajes(request.nextUrl.searchParams);
  });
}

export function POST(request) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    return crearAnclaje(await cuerpo(request));
  }, 201);
}