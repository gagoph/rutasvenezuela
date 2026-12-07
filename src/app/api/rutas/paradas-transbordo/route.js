// Autor: Andrés Castellanos — REQ-CON-06: paradas y puntos de transbordo de una ruta, con estado de sus vías
import { responder } from '@/lib/api';
import { claveDeParams } from '@/modulos/rutas/clave';
import { paradasEnRuta } from '@/modulos/rutas/consultas';

export function GET(request) {
  return responder(() => paradasEnRuta(claveDeParams(request.nextUrl.searchParams)));
}
