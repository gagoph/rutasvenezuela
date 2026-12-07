// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-08: un visitante (su llave es tipo + número de documento)
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { obtenerVisitante, actualizarVisitante, eliminarVisitante } from '@/modulos/actores/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    const { tipo, numero } = await params;
    return obtenerVisitante(tipo, numero);
  });
}
export function PUT(request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    const { tipo, numero } = await params;
    return actualizarVisitante(tipo, numero, await cuerpo(request));
  });
}
export function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    const { tipo, numero } = await params;
    return eliminarVisitante(tipo, numero);
  });
}
