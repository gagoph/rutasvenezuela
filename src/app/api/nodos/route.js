// Autor: Andrés Castellanos — CRUD-02: nodos (GET listar). Un nodo se crea desde el formulario del tramo
// que lo usa, porque todo nodo debe ser inicio o fin de algún tramo (restricción 82).
import { responder } from '@/lib/api';
import { listarNodos } from '@/modulos/vialidad/consultas';

export function GET(request) {
  return responder(() => listarNodos(request.nextUrl.searchParams));
}
