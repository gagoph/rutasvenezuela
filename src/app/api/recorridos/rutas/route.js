// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-14 (V-05): rutas que el visitante puede recorrer
// (las fijas y las dinámicas que él creó), para el selector de "Iniciar recorrido".
import { responder } from '@/lib/api';
import { exigirVisitante } from '@/modulos/recorridos/permisos';
import { rutasParaRecorrer } from '@/modulos/recorridos/consultas';

export function GET() {
  return responder(async () => rutasParaRecorrer(await exigirVisitante()));
}
