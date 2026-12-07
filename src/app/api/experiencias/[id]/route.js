// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-12: Experiencia individual
import { cuerpo, invalido } from '@/lib/api';
import { decodificarClave } from '@/modulos/territorio/clave';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirRoles } from '@/modulos/territorio/permisos';
import { obtenerExperiencia, actualizarExperiencia, eliminarExperiencia } from '@/modulos/comercial/experiencias';

const ROLES_GESTION = ['comercio', 'guia', 'administrador'];

function leerClaveExperiencia(id) {
  const partes = decodificarClave(id, 2);
  if (!partes) throw invalido('Identificador de experiencia inválido');
  return partes;
}

export function GET(_request, { params }) {
  return responderBloque2(async () => {
    await exigirSesion();
    const { id } = await params;
    const [titulo, fechaAct] = leerClaveExperiencia(id);
    return obtenerExperiencia(titulo, fechaAct);
  });
}

export function PUT(request, { params }) {
  return responderBloque2(async () => {
    const sesion = await exigirRoles(ROLES_GESTION, 'Solo comercios, guías y administradores pueden editar experiencias');
    const { id } = await params;
    const [titulo, fechaAct] = leerClaveExperiencia(id);
    return actualizarExperiencia(sesion, titulo, fechaAct, await cuerpo(request));
  });
}

export function DELETE(_request, { params }) {
  return responderBloque2(async () => {
    const sesion = await exigirRoles(ROLES_GESTION, 'Solo comercios, guías y administradores pueden eliminar experiencias');
    const { id } = await params;
    const [titulo, fechaAct] = leerClaveExperiencia(id);
    return eliminarExperiencia(sesion, titulo, fechaAct);
  });
}