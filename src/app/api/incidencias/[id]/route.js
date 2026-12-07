// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-13: una incidencia (GET detalle; DELETE descarta un reporte preliminar)
import { responder } from '@/lib/api';
import { exigirBandeja, exigirInstitucion } from '@/modulos/incidencias/permisos';
import { obtenerIncidencia, descartarIncidencia } from '@/modulos/incidencias/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirBandeja();
    return obtenerIncidencia((await params).id);
  });
}
export function DELETE(_request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return descartarIncidencia((await params).id);
  });
}
