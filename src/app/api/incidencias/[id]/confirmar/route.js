// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-13: confirmar una incidencia preliminar (sp_confirmar_incidencia). Solo institución.
import { responder, cuerpo } from '@/lib/api';
import { exigirInstitucion } from '@/modulos/incidencias/permisos';
import { confirmarIncidencia } from '@/modulos/incidencias/consultas';

export function POST(request, { params }) {
  return responder(async () => {
    const sesion = await exigirInstitucion();
    return confirmarIncidencia(sesion, (await params).id, await cuerpo(request));
  });
}
