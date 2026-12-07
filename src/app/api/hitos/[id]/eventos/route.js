// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-04: Eventos de un hito
import { cuerpo, invalido } from '@/lib/api';
import { decodificarClave } from '@/modulos/territorio/clave';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirInstitucion } from '@/modulos/territorio/permisos';
import { crearEvento, actualizarEvento, eliminarEvento } from '@/modulos/territorio/consultas';

function leerClaveHito(id) {
  const partes = decodificarClave(id, 4);
  if (!partes) throw invalido('Identificador de hito inválido');
  return partes;
}

export function POST(request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, nom] = leerClaveHito(id);
    return crearEvento(est, mun, par, nom, await cuerpo(request));
  }, 201);
}

export function PUT(request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, nom] = leerClaveHito(id);
    return actualizarEvento(est, mun, par, nom, await cuerpo(request));
  });
}

export function DELETE(request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, nom] = leerClaveHito(id);
    return eliminarEvento(est, mun, par, nom, request.nextUrl.searchParams);
  });
}