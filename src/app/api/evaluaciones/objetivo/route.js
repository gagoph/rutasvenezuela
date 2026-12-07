// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-06): lo que se va a evaluar (?recorrido=... o
// ?visita=...), si se puede evaluar y por qué no (R27 y R32).
import { responder } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { objetivoEvaluacion } from '@/modulos/recorridos/consultas';

export function GET(request) {
  return responder(async () => objetivoEvaluacion(await exigirVisitante(), request.nextUrl.searchParams));
}
