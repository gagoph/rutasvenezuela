// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CON-07: Verificación y canje de credenciales (GC-02)
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirRoles } from '@/modulos/territorio/permisos';
import { verificarCredencialParaValidador, canjearCredencial } from '@/modulos/comercial/consultas';

const ROLES_VALIDADORES = ['comercio', 'guia', 'administrador'];

export function GET(request) {
  return responderBloque2(async () => {
    const sesion = await exigirRoles(ROLES_VALIDADORES, 'Solo comercios y guías pueden verificar credenciales');
    return verificarCredencialParaValidador(sesion, request.nextUrl.searchParams.get('codigo'));
  });
}

export function POST(request) {
  return responderBloque2(async () => {
    const sesion = await exigirRoles(ROLES_VALIDADORES, 'Solo comercios y guías pueden canjear credenciales');
    const datos = await cuerpo(request);
    return canjearCredencial(sesion, datos.cod_verificacion);
  });
}