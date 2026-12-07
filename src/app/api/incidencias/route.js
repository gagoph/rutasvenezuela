// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-13: bandeja de incidencias (GET, institución y administrador)
// y reportar una incidencia (POST, visitante, guía o institución; V-09 e I-08).
import { responder, cuerpo } from '@/lib/api';
import { exigirBandeja, exigirReportante } from '@/modulos/incidencias/permisos';
import { listarIncidencias, registrarIncidencia } from '@/modulos/incidencias/consultas';

export function GET(request) {
  return responder(async () => {
    await exigirBandeja();
    return listarIncidencias(request.nextUrl.searchParams);
  });
}
export function POST(request) {
  return responder(async () => {
    const sesion = await exigirReportante();
    return registrarIncidencia(sesion, await cuerpo(request));
  }, 201);
}
