// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-03: Categoría individual
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirInstitucion } from '@/modulos/territorio/permisos';
import { obtenerCategoria, actualizarCategoria, eliminarCategoria } from '@/modulos/territorio/consultas';

export function GET(_request, { params }) {
  return responderBloque2(async () => {
    await exigirSesion();
    const { nombre } = await params;
    return obtenerCategoria(decodeURIComponent(nombre));
  });
}

export function PUT(request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { nombre } = await params;
    return actualizarCategoria(decodeURIComponent(nombre), await cuerpo(request));
  });
}

export function DELETE(_request, { params }) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    const { nombre } = await params;
    return eliminarCategoria(decodeURIComponent(nombre));
  });
}