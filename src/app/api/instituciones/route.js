// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-11: instituciones (GET listar con filtro por nivel, POST crear). Solo administrador.
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { listarInstituciones, crearInstitucion } from '@/modulos/actores/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirAdmin();
    return listarInstituciones(request.nextUrl.searchParams);
  });
}
export function POST(request) {
  return responder(async () => {
    await exigirAdmin();
    return crearInstitucion(await cuerpo(request));
  }, 201);
}
