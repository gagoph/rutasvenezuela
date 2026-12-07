// Autor: Héctor Gago (C.I. 31.065.384) — REP-05 (V-12): hoja de ruta personalizada.
// GET [?ruta=estado|municipio|nombre] → { rutas, hoja }. Solo el visitante, con su propio documento.
import { responder } from '@/lib/api';
import { exigirVisitante } from '@/modulos/reportes/permisos';
import { hojaDeRuta } from '@/modulos/reportes/consultas';

export function GET(request) {
  return responder(async () => {
    const visitante = await exigirVisitante();
    return hojaDeRuta(request.nextUrl.searchParams, visitante);
  });
}
