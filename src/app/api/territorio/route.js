// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CRUD-01: Delimitación territorial
import { cuerpo } from '@/lib/api';
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion, exigirInstitucion } from '@/modulos/territorio/permisos';
import {
  obtenerArbolTerritorio,
  crearTerritorio,
  renombrarTerritorio,
  eliminarTerritorio,
} from '@/modulos/territorio/consultas';

export function GET() {
  return responderBloque2(async () => {
    await exigirSesion();
    return obtenerArbolTerritorio();
  });
}

export function POST(request) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    return crearTerritorio(await cuerpo(request));
  }, 201);
}

export function PUT(request) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    return renombrarTerritorio(await cuerpo(request));
  });
}

export function DELETE(request) {
  return responderBloque2(async () => {
    await exigirInstitucion();
    return eliminarTerritorio(request.nextUrl.searchParams);
  });
}