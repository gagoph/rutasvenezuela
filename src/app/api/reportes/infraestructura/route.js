// Autor: Andrés Castellanos — REQ-REP-01 en JSON (?estado=&municipio=&parroquia=&severidad=&tipo=)
import { responder } from '@/lib/api';
import { reporteInfraestructura } from '@/modulos/rutas/consultas';
import { exigirInstitucion } from '@/modulos/rutas/permisos';

export function GET(request) {
  return responder(async () => {
    await exigirInstitucion();
    return reporteInfraestructura(request.nextUrl.searchParams);
  });
}
