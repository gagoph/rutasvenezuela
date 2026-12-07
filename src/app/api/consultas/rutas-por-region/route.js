// Autor: Héctor Gago (C.I. 31.065.384) — CON-02 (V-01): rutas por región y categoría.
// GET ?estado=&municipio=&categoria=&tipo=&dificultad=&duracion_max= (+ pagina, tamano, buscar, orden, dir)
// → { filas, total } para TablaDatos (fn_rutas_por_region). Cualquier actor con sesión.
import { responder } from '@/lib/api';
import { exigirSesion } from '@/modulos/consultas/permisos';
import { rutasPorRegion } from '@/modulos/consultas/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirSesion();
    return rutasPorRegion(request.nextUrl.searchParams);
  });
}
