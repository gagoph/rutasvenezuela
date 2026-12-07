// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-05): mis visitas a hitos (GET con paginado, búsqueda
// y orden) y registrar una visita (POST). Solo el visitante, con sus propios datos.
import { responder, cuerpo } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { listarVisitas, registrarVisita } from '@/modulos/recorridos/consultas';

export function GET(request) {
  return responder(async () => listarVisitas(await exigirVisitante(), request.nextUrl.searchParams));
}
export function POST(request) {
  return responder(async () => registrarVisita(await exigirVisitante(), await cuerpo(request)), 201);
}
