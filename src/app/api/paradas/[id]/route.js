// Autor: Andrés Castellanos — CRUD-07: una parada (el id es su código de terminal)
import { responder, cuerpo } from '@/lib/api';
import { obtenerParada, actualizarParada, eliminarParada } from '@/modulos/vialidad/consultas';

export async function GET(_request, { params }) {
  return responder(async () => obtenerParada((await params).id));
}
export async function PUT(request, { params }) {
  return responder(async () => actualizarParada((await params).id, await cuerpo(request)));
}
export async function DELETE(_request, { params }) {
  return responder(async () => eliminarParada((await params).id));
}
