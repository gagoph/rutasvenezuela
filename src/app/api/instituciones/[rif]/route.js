// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-11: una institución (GET, PUT, DELETE; su llave es el RIF institucional)
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { obtenerInstitucion, actualizarInstitucion, eliminarInstitucion } from '@/modulos/actores/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    return obtenerInstitucion((await params).rif);
  });
}
export function PUT(request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    return actualizarInstitucion((await params).rif, await cuerpo(request));
  });
}
export function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    return eliminarInstitucion((await params).rif);
  });
}
