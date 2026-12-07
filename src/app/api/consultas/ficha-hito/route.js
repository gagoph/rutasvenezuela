// Autor: Héctor Gago (C.I. 31.065.384) — CON-01 (V-03): ficha integral de hito.
// GET ?estado=&municipio=&parroquia=&hito=  → la ficha completa (fn_ficha_hito). Cualquier actor con sesión.
import { responder } from '@/lib/api';
import { exigirSesion } from '@/modulos/consultas/permisos';
import { fichaHito } from '@/modulos/consultas/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirSesion();
    return fichaHito(request.nextUrl.searchParams);
  });
}
