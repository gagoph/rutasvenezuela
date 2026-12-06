// Autor: Andrés Castellanos — REQ-CON-03: servicios a lo largo de una ruta y tiempo estimado de llegada
// ?estado=&municipio=&nombre=&categoria=gastronomía&modo=a pie
import { responder } from '@/lib/api';
import { claveDeParams } from '@/modulos/rutas/clave';
import { serviciosEnRuta } from '@/modulos/rutas/consultas';

export function GET(request) {
  const sp = request.nextUrl.searchParams;
  return responder(() => serviciosEnRuta(claveDeParams(sp), sp.get('categoria'), sp.get('modo')));
}
