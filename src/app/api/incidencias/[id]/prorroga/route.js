// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-13: registrar una prórroga (sp_registrar_prorroga). Solo institución.
import { responder, cuerpo } from '@/lib/api';
import { exigirInstitucion } from '@/modulos/incidencias/permisos';
import { registrarProrroga } from '@/modulos/incidencias/consultas';

export function POST(request, { params }) {
  return responder(async () => {
    await exigirInstitucion();
    return registrarProrroga((await params).id, await cuerpo(request));
  }, 201);
}
