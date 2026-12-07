// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-09: guías (GET listar, POST crear). Solo administrador.
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { listarGuias, crearGuia } from '@/modulos/actores/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirAdmin();
    return listarGuias(request.nextUrl.searchParams);
  });
}
export function POST(request) {
  return responder(async () => {
    await exigirAdmin();
    return crearGuia(await cuerpo(request));
  }, 201);
}
