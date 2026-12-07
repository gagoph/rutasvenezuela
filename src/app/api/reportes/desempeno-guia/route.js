// Autor: Héctor Gago (C.I. 31.065.384) — REP-04 (G-02): desempeño y contrataciones del guía.
// GET ?mes=AAAA-MM[&guia=rtn|licencia] → { reporte, mes_actual, guias }.
// El guía ve el suyo (se ignora ?guia); el administrador elige cualquier guía. Los demás: 403.
import { responder } from '@/lib/api';
import { exigirGuiaOAdministrador } from '@/modulos/reportes/permisos';
import { desempenoGuia } from '@/modulos/reportes/consultas';

export function GET(request) {
  return responder(async () => {
    const acceso = await exigirGuiaOAdministrador();
    return desempenoGuia(request.nextUrl.searchParams, acceso);
  });
}
