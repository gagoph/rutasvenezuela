// Autor: Andrés Castellanos — CRUD-06: una ruta. Su clave viaja como ?estado=&municipio=&nombre=
import { responder, cuerpo } from '@/lib/api';
import { claveDeParams } from '@/modulos/rutas/clave';
import { obtenerRuta, actualizarRuta, eliminarRuta } from '@/modulos/rutas/consultas';

export function GET(request) {
  return responder(() => obtenerRuta(claveDeParams(request.nextUrl.searchParams)));
}
export async function PUT(request) {
  return responder(async () => actualizarRuta(claveDeParams(request.nextUrl.searchParams), await cuerpo(request)));
}
export function DELETE(request) {
  return responder(() => eliminarRuta(claveDeParams(request.nextUrl.searchParams)));
}
