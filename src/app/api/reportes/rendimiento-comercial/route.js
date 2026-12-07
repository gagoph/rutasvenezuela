// Autor: Andrés Castellanos — REQ-REP-03 en JSON (?rif=&tipo=experiencia|servicio&buscar=)
import { responder } from '@/lib/api';
import { reporteRendimientoComercial } from '@/modulos/rutas/consultas';
import { exigirRoles, rifComercio } from '@/modulos/rutas/permisos';

export function GET(request) {
  return responder(async () => {
    const sesion = await exigirRoles(
      ['comercio', 'institucion', 'administrador'],
      'Solo los comercios, las instituciones y el administrador pueden consultar este reporte',
    );
    const params = Object.fromEntries(request.nextUrl.searchParams);
    if (sesion.rol === 'comercio') {
      const { rif } = await rifComercio(sesion);
      params.rif = rif;
    }
    return reporteRendimientoComercial(params);
  });
}
