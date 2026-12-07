// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-05): un recorrido, identificado por su fecha y hora
// de inicio (AAAA-MM-DDTHH:MM:SS). GET lo muestra, PATCH lo finaliza y DELETE lo borra con su evaluación.
import { responder, invalido } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { obtenerRecorrido, finalizarRecorrido, eliminarRecorrido } from '@/modulos/recorridos/consultas';

// PATCH sin cuerpo = finalizar ahora; con { fin } = finalizar en esa fecha y hora.
async function cuerpoOpcional(request) {
  const textoCuerpo = await request.text();
  if (!textoCuerpo.trim()) return {};
  try {
    return JSON.parse(textoCuerpo);
  } catch {
    throw invalido('El cuerpo de la petición no es un JSON válido');
  }
}

export function GET(_request, { params }) {
  return responder(async () => obtenerRecorrido(await exigirVisitante(), (await params).inicio));
}
export function PATCH(request, { params }) {
  return responder(async () => {
    const vis = await exigirVisitante();
    return finalizarRecorrido(vis, (await params).inicio, await cuerpoOpcional(request));
  });
}
export function DELETE(_request, { params }) {
  return responder(async () => eliminarRecorrido(await exigirVisitante(), (await params).inicio));
}
