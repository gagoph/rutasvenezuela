// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-09: un guía (su llave es RTN + código de licencia)
import { responder, cuerpo } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { obtenerGuia, actualizarGuia, eliminarGuia } from '@/modulos/actores/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    const { rtn, licencia } = await params;
    return obtenerGuia(rtn, licencia);
  });
}
export function PUT(request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    const { rtn, licencia } = await params;
    return actualizarGuia(rtn, licencia, await cuerpo(request));
  });
}
export function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirAdmin();
    const { rtn, licencia } = await params;
    return eliminarGuia(rtn, licencia);
  });
}
