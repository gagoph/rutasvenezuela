// Autor: Andrés Castellanos — CRUD-02: vías (GET listar, POST crear con su primer tramo)
import { responder, cuerpo } from '@/lib/api';
import { listarVias, crearVia } from '@/modulos/vialidad/consultas';
import { exigirInstitucion } from '@/modulos/rutas/permisos';

export function GET(request) {
  return responder(() => listarVias(request.nextUrl.searchParams));
}
export async function POST(request) {
  return responder(async () => {
    await exigirInstitucion();
    return crearVia(await cuerpo(request));
  }, 201);
}
