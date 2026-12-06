// Autor: Andrés Castellanos — CRUD-02: tramos (GET listar con ?cod_via=, POST crear)
import { responder, cuerpo } from '@/lib/api';
import { listarTramos, crearTramo } from '@/modulos/vialidad/consultas';

export function GET(request) {
  return responder(() => listarTramos(request.nextUrl.searchParams));
}
export async function POST(request) {
  return responder(async () => crearTramo(await cuerpo(request)), 201);
}
