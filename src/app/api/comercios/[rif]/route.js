// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-10: un comercio (su llave es el RIF)
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { obtenerComercio, actualizarComercio, eliminarComercio } from '@/modulos/actores/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    return obtenerComercio((await params).rif);
  });
}
export function PUT(request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    return actualizarComercio((await params).rif, await cuerpo(request));
  });
}
export function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    return eliminarComercio((await params).rif);
  });
}
