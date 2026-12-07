'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283) — adapta la ruta obtenida en servidor al formulario de edición
import EditorRuta, { rutaAFormulario } from '@/modulos/rutas/componentes/EditorRuta';

export default function EditarRutaCliente({ ruta }) {
  return <EditorRuta inicial={rutaAFormulario(ruta)} />;
}
