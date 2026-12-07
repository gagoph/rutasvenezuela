// Autor: Andrés Castellanos — CRUD-02: un nodo (GET, PUT, DELETE)
import { responder, cuerpo } from '@/lib/api';
import { obtenerNodo, actualizarNodo, eliminarNodo } from '@/modulos/vialidad/consultas';
import { exigirInstitucion } from '@/modulos/rutas/permisos';

export async function GET(_request, { params }) {
  return responder(async () => obtenerNodo((await params).id));
}
export async function PUT(request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return actualizarNodo((await params).id, await cuerpo(request));
  });
}
export async function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return eliminarNodo((await params).id);
  });
}
