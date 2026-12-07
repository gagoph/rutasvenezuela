// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-12: Experiencias promocionales
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirRoles } from '@/modulos/territorio/permisos';
import { listarExperiencias, crearExperiencia } from '@/modulos/comercial/experiencias';

const ROLES_GESTION = ['comercio', 'guia', 'administrador'];

export function GET(request) {
  return responderBloque2(async () => {
    const sesion = await exigirSesion();
    return listarExperiencias(sesion, request.nextUrl.searchParams);
  });
}

export function POST(request) {
  return responderBloque2(async () => {
    const sesion = await exigirRoles(ROLES_GESTION, 'Solo comercios, guías y administradores pueden crear experiencias');
    return crearExperiencia(sesion, await cuerpo(request));
  }, 201);
}