// Autor: Andrés Castellanos — CRUD-06: una ruta. Su clave viaja como ?estado=&municipio=&nombre=
import { responder, cuerpo } from '@/lib/api';
import { claveDeParams } from '@/modulos/rutas/clave';
import { obtenerRuta, actualizarRuta, eliminarRuta } from '@/modulos/rutas/consultas';
import { exigirGestionRuta } from '@/modulos/rutas/permisos';

export function GET(request) {
  return responder(() => obtenerRuta(claveDeParams(request.nextUrl.searchParams)));
}

export async function PUT(request) {
  return responder(async () => {
    const clave = claveDeParams(request.nextUrl.searchParams);
    await exigirGestionRuta(clave);
    return actualizarRuta(clave, await cuerpo(request));
  });
}

export async function DELETE(request) {
  return responder(async () => {
    const clave = claveDeParams(request.nextUrl.searchParams);
    await exigirGestionRuta(clave);
    return eliminarRuta(clave);
  });
}
