// Autor: Andrés Castellanos — REQ-REP-01 en JSON (?estado=&municipio=&parroquia=&severidad=&tipo=)
import { responder } from '@/lib/api';
import { reporteInfraestructura } from '@/modulos/rutas/consultas';

export function GET(request) {
  return responder(() => reporteInfraestructura(request.nextUrl.searchParams));
}
