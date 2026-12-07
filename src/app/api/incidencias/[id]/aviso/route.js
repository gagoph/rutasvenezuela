// Autor: Héctor Gago (C.I. 31.065.384) — FVA-02: destinatarios y texto del aviso por correo
// (fn_credenciales_afectadas y fn_tramos_alternos). Solo institución.
import { responder } from '@/lib/api';
import { exigirInstitucion } from '@/modulos/incidencias/permisos';
import { avisoIncidencia } from '@/modulos/incidencias/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return avisoIncidencia((await params).id);
  });
}
