// Autor: Héctor Gago (C.I. 31.065.384) — FVA-02: destinatarios y texto del aviso por correo
// (fn_credenciales_afectadas y fn_tramos_alternos). Solo institución: el administrador no ve los correos.
import { responder } from '@/lib/api';
import { exigirActor } from '@/modulos/incidencias/permisos';
import { avisoIncidencia } from '@/modulos/incidencias/consultas';

export function GET(_request, { params }) {
  return responder(async () => {
    await exigirActor(['institucion'], 'Solo una institución puede ver el aviso por correo a los visitantes (FVA-02)');
    return avisoIncidencia((await params).id);
  });
}
