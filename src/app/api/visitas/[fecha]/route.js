// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-05): una visita, identificada por su fecha y hora
// (AAAA-MM-DDTHH:MM:SS). GET la muestra y DELETE la borra con su evaluación.
import { responder } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { obtenerVisita, eliminarVisita } from '@/modulos/recorridos/consultas';

export function GET(_request, { params }) {
  return responder(async () => obtenerVisita(await exigirVisitante(), (await params).fecha));
}
export function DELETE(_request, { params }) {
  return responder(async () => eliminarVisita(await exigirVisitante(), (await params).fecha));
}
