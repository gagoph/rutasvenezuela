// Autor: Andrés Castellanos — CRUD-02: vías (GET listar, POST crear con su primer tramo)
import { responder, cuerpo } from '@/lib/api';
import { listarVias, crearVia } from '@/modulos/vialidad/consultas';

export function GET(request) {
  return responder(() => listarVias(request.nextUrl.searchParams));
}
export async function POST(request) {
  return responder(async () => crearVia(await cuerpo(request)), 201);
}
