// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14: mis evaluaciones (GET, V-13, con paginado, búsqueda
// y orden) y evaluar un recorrido completado o una visita (POST, V-06). Solo el visitante.
import { responder, cuerpo } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { listarEvaluaciones, crearEvaluacion } from '@/modulos/recorridos/consultas';

export function GET(request) {
  return responder(async () => listarEvaluaciones(await exigirVisitante(), request.nextUrl.searchParams));
}
export function POST(request) {
  return responder(async () => crearEvaluacion(await exigirVisitante(), await cuerpo(request)), 201);
}
