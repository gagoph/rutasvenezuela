// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-13): una evaluación por su código de reseña.
// GET la muestra, PUT cambia calificación, seguridad y opinión, y DELETE la borra. Solo sus propias evaluaciones.
import { responder, cuerpo } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { obtenerEvaluacion, editarEvaluacion, eliminarEvaluacion } from '@/modulos/recorridos/consultas';

export function GET(_request, { params }) {
  return responder(async () => obtenerEvaluacion(await exigirVisitante(), (await params).cod));
}
export function PUT(request, { params }) {
  return responder(async () => editarEvaluacion(await exigirVisitante(), (await params).cod, await cuerpo(request)));
}
export function DELETE(_request, { params }) {
  return responder(async () => eliminarEvaluacion(await exigirVisitante(), (await params).cod));
}
