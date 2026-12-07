// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-REP-02: Reporte de afluencia, calidad y seguridad (I-11)
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirRoles } from '@/modulos/territorio/permisos';
import { obtenerOpcionesReporteAfluencia, obtenerReporteAfluencia } from '@/modulos/reportes/afluencia';

const ROLES_REPORTE = ['institucion', 'administrador'];

export function GET(request) {
  return responderBloque2(async () => {
    await exigirRoles(ROLES_REPORTE, 'Solo instituciones y administradores pueden consultar este reporte');
    const params = request.nextUrl.searchParams;
    if (params.get('modo') === 'opciones') {
      return obtenerOpcionesReporteAfluencia();
    }
    return obtenerReporteAfluencia(params);
  });
}