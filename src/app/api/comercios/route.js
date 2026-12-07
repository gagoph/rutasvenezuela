// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-10: comercios (GET listar, POST crear). Solo administrador.
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { listarComercios, crearComercio } from '@/modulos/actores/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirAdmin();
    return listarComercios(request.nextUrl.searchParams);
  });
}
export function POST(request) {
  return responder(async () => {
    await exigirAdmin();
    return crearComercio(await cuerpo(request));
  }, 201);
}
