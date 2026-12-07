// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-03: Hitos
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirInstitucion } from '@/modulos/territorio/permisos';
import { listarHitos, crearHito } from '@/modulos/territorio/consultas';

export function GET(request) {
  return responderBloque2(async () => {
    await exigirSesion();
    return listarHitos(request.nextUrl.searchParams);
  });
}

export function POST(request) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    return crearHito(await cuerpo(request));
  }, 201);
}