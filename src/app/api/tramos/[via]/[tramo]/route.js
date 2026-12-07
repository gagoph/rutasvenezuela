// Autor: Andrés Castellanos — CRUD-02: un tramo (clave: vía + número de tramo)
import { responder, cuerpo } from '@/lib/api';
import { obtenerTramo, actualizarTramo, eliminarTramo } from '@/modulos/vialidad/consultas';
import { exigirInstitucion } from '@/modulos/rutas/permisos';

export async function GET(_request, { params }) {
  return responder(async () => { const p = await params; return obtenerTramo(p.via, p.tramo); });
}
export async function PUT(request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    const p = await params;
    return actualizarTramo(p.via, p.tramo, await cuerpo(request));
  });
}
export async function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    const p = await params;
    return eliminarTramo(p.via, p.tramo);
  });
}
