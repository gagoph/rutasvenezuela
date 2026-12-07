// Autor: Héctor Gago (C.I. 31.065.384) — G-01: rutas a las que está adscrito el guía con sesión
//   GET    /api/perfil/adscripciones  → { adscritas, disponibles }
//   POST   /api/perfil/adscripciones  { nombre_estado, nombre_municipio, nombre_ruta }  → se adscribe
//   DELETE /api/perfil/adscripciones?estado=&municipio=&nombre=  → deja la ruta (R51 lo revisa la base)
import { cuerpo, responder } from '@/lib/api';
import { claveDeParams } from '@/modulos/rutas/clave';
import { exigirPerfil } from '@/modulos/perfil/permisos';
import { adscripcionesGuia, agregarAdscripcion, quitarAdscripcion } from '@/modulos/perfil/consultas';

const SOLO_GUIA = 'Las rutas adscritas solo las gestiona el propio guía';

export function GET() {
  return responder(async () => {
    const { llave } = await exigirPerfil(['guia'], SOLO_GUIA);
    return adscripcionesGuia(llave);
  });
}

export function POST(request) {
  return responder(async () => {
    const { llave } = await exigirPerfil(['guia'], SOLO_GUIA);
    return agregarAdscripcion(llave, await cuerpo(request));
  }, 201);
}

export function DELETE(request) {
  return responder(async () => {
    const { llave } = await exigirPerfil(['guia'], SOLO_GUIA);
    return quitarAdscripcion(llave, claveDeParams(new URL(request.url).searchParams));
  });
}
