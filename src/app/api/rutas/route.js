// Autor: Andrés Castellanos — CRUD-06: rutas (GET listar con filtros, POST crear fija o dinámica)
import { responder, cuerpo } from '@/lib/api';
import { listarRutas, crearRuta } from '@/modulos/rutas/consultas';

export function GET(request) {
  return responder(() => listarRutas(request.nextUrl.searchParams));
}
export async function POST(request) {
  return responder(async () => crearRuta(await cuerpo(request)), 201);
}
