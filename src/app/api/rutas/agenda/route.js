// Autor: Andrés Castellanos — REQ-FVA-01: agenda cultural de una ruta en una fecha (?fecha=AAAA-MM-DD)
import { responder } from '@/lib/api';
import { claveDeParams } from '@/modulos/rutas/clave';
import { agendaCultural } from '@/modulos/rutas/consultas';

export function GET(request) {
  const sp = request.nextUrl.searchParams;
  return responder(() => agendaCultural(claveDeParams(sp), sp.get('fecha')));
}
