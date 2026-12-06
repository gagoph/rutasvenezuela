// Autor: Andrés Castellanos — listas para los formularios: hitos, paradas, categorias, territorio, tramos, nodos
import { responder } from '@/lib/api';
import { opciones } from '@/modulos/rutas/consultas';
import { opcionesTramos, opcionesNodos, opcionesVias } from '@/modulos/vialidad/consultas';

export async function GET(_request, { params }) {
  return responder(async () => {
    const { tipo } = await params;
    if (tipo === 'tramos') return opcionesTramos();
    if (tipo === 'nodos') return opcionesNodos();
    if (tipo === 'vias') return opcionesVias();
    return opciones(tipo);
  });
}
