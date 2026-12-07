// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-03: Hito individual
import { cuerpo, invalido } from '@/lib/api';
import { decodificarClave } from '@/modulos/territorio/clave';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirInstitucion } from '@/modulos/territorio/permisos';
import { obtenerHito, obtenerHitoPorIndice, actualizarHito, eliminarHito } from '@/modulos/territorio/consultas';

function leerClaveHito(id) {
  const partes = decodificarClave(id, 4);
  if (!partes) throw invalido('Identificador de hito inválido');
  return partes;
}

export function GET(_request, { params }) {
  return responderBloque2(async () => {
    await exigirSesion();
    const { id } = await params;
    // Soporta enlaces numéricos del menú lateral (/hitos/1)
    if (/^\d+$/.test(id) && Number(id) >= 1) {
      return obtenerHitoPorIndice(Number(id));
    }
    const [est, mun, par, nom] = leerClaveHito(id);
    return obtenerHito(est, mun, par, nom);
  });
}

export function PUT(request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, nom] = leerClaveHito(id);
    return actualizarHito(est, mun, par, nom, await cuerpo(request));
  });
}

export function DELETE(_request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { id } = await params;
    const [est, mun, par, nom] = leerClaveHito(id);
    return eliminarHito(est, mun, par, nom);
  });
}