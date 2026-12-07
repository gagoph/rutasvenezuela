// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-09: idiomas y especialidades ya usados (sugerencias de los chips)
import { responder } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { opcionesGuias } from '@/modulos/actores/consultas';

export function GET() {
  return responder(async () => {
    await exigirAdmin();
    return opcionesGuias();
  });
}
