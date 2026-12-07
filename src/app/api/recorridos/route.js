// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-05): mis recorridos (GET con paginado, búsqueda y orden)
// e iniciar un recorrido (POST). Solo el visitante, con sus propios datos.
import { responder, cuerpo } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { listarRecorridos, iniciarRecorrido } from '@/modulos/recorridos/consultas';

export function GET(request) {
  return responder(async () => listarRecorridos(await exigirVisitante(), request.nextUrl.searchParams));
}
export function POST(request) {
  return responder(async () => iniciarRecorrido(await exigirVisitante(), await cuerpo(request)), 201);
}
