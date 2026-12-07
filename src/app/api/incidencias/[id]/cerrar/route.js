// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-13: cerrar una incidencia activa (sp_cerrar_incidencia). Solo institución.
import { responder } from '@/lib/api';
import { exigirInstitucion } from '@/modulos/incidencias/permisos';
import { cerrarIncidencia } from '@/modulos/incidencias/consultas';

export function POST(_request, { params }) {
  return responder(async () => {
    const sesion = await exigirInstitucion();
    return cerrarIncidencia(sesion, (await params).id);
  });
}
