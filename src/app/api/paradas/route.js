// Autor: Andrés Castellanos — CRUD-07: paradas de transporte (GET listar, POST crear)
import { responder, cuerpo } from '@/lib/api';
import { listarParadas, crearParada } from '@/modulos/vialidad/consultas';

export function GET(request) {
  return responder(() => listarParadas(request.nextUrl.searchParams));
}
export async function POST(request) {
  return responder(async () => crearParada(await cuerpo(request)), 201);
}
