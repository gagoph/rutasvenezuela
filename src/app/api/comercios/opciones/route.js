// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-10: categorías comerciales (sugerencias y filtro)
import { responder } from '@/lib/api';
import { exigirAdmin } from '@/modulos/actores/permisos';
import { opcionesComercios } from '@/modulos/actores/consultas';

export function GET() {
  return responder(async () => {
    await exigirAdmin();
    return opcionesComercios();
  });
}
