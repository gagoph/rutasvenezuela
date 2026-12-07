// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-08: visitantes (GET listar, POST crear). Solo administrador.
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { listarVisitantes, crearVisitante } from '@/modulos/actores/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirAdmin();
    return listarVisitantes(request.nextUrl.searchParams);
  });
}
export function POST(request) {
  return responder(async () => {
    await exigirAdmin();
    return crearVisitante(await cuerpo(request));
  }, 201);
}
