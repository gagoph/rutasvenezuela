// Autor: Andrés Castellanos — REQ-REP-03 en JSON (?rif=&tipo=experiencia|servicio&buscar=)
import { responder } from '@/lib/api';
import { reporteRendimientoComercial } from '@/modulos/rutas/consultas';

export function GET(request) {
  return responder(() => reporteRendimientoComercial(request.nextUrl.searchParams));
}
