// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-05: Punto de anclaje RA individual
import { cuerpo, invalido } from '@/lib/api';
import { decodificarClave } from '@/modulos/territorio/clave';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirInstitucion } from '@/modulos/territorio/permisos';
import { obtenerAnclaje, actualizarAnclaje, eliminarAnclaje } from '@/modulos/realidad-aumentada/consultas';

function leerClaveAnclaje(id) {
  const partes = decodificarClave(id, 5);
  if (!partes) throw invalido('Identificador de anclaje inválido');
  return partes;
}

export function GET(_request, { params }) {
  return responderBloque2(async () => {
    await exigirSesion();
    const { id } = await params;
    const [est, mun, par, hito, num] = leerClaveAnclaje(id);
    return obtenerAnclaje(est, mun, par, hito, Number(num));
  });
}

export function PUT(request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, hito, num] = leerClaveAnclaje(id);
    return actualizarAnclaje(est, mun, par, hito, Number(num), await cuerpo(request));
  });
}

export function DELETE(_request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, hito, num] = leerClaveAnclaje(id);
    return eliminarAnclaje(est, mun, par, hito, Number(num));
  });
}