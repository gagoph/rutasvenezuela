// Autor: Andrés Castellanos — CRUD-07: paradas de transporte (GET listar, POST crear)
import { responder, cuerpo } from '@/lib/api';
import { listarParadas, crearParada } from '@/modulos/vialidad/consultas';
import { exigirInstitucion } from '@/modulos/rutas/permisos';

export function GET(request) {
  return responder(() => listarParadas(request.nextUrl.searchParams));
}
export async function POST(request) {
  return responder(async () => {
    await exigirInstitucion();
    return crearParada(await cuerpo(request));
  }, 201);
}
