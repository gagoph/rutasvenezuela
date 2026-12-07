// Autor: Andrés Castellanos — CRUD-07: una parada (el id es su código de terminal)
import { responder, cuerpo } from '@/lib/api';
import { obtenerParada, actualizarParada, eliminarParada } from '@/modulos/vialidad/consultas';
import { exigirInstitucion } from '@/modulos/rutas/permisos';

export async function GET(_request, { params }) {
  return responder(async () => obtenerParada((await params).id));
}
export async function PUT(request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return actualizarParada((await params).id, await cuerpo(request));
  });
}
export async function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return eliminarParada((await params).id);
  });
}
