// Autor: Andrés Castellanos — CRUD-02: una vía (GET, PUT, DELETE)
import { responder, cuerpo } from '@/lib/api';
import { obtenerVia, actualizarVia, eliminarVia } from '@/modulos/vialidad/consultas';

export async function GET(_request, { params }) {
  return responder(async () => obtenerVia((await params).id));
}
export async function PUT(request, { params }) {
  return responder(async () => actualizarVia((await params).id, await cuerpo(request)));
}
export async function DELETE(_request, { params }) {
  return responder(async () => eliminarVia((await params).id));
}
