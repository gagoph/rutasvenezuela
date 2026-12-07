// Autor: Héctor Gago (C.I. 31.065.384) — "Mi perfil" del actor con sesión (V-11, G-01, C-01 e institución)
//   GET  /api/perfil  → { rol, perfil }  datos del actor de la sesión
//   PUT  /api/perfil  → guarda sus datos (la llave del actor sale de la sesión, no del cuerpo)
// La contraseña se cambia en /api/perfil/contrasena (pide la actual).
import { cuerpo, responder } from '@/lib/api';
import { iniciarSesion } from '@/lib/sesion';
import { exigirPerfil } from '@/modulos/perfil/permisos';
import { guardarPerfil, obtenerPerfil } from '@/modulos/perfil/consultas';

export function GET() {
  return responder(async () => {
    const { sesion, llave } = await exigirPerfil();
    return { rol: sesion.rol, perfil: await obtenerPerfil(sesion.rol, llave) };
  });
}

export function PUT(request) {
  return responder(async () => {
    const { sesion, llave } = await exigirPerfil();
    const { perfil, nombre } = await guardarPerfil(sesion.rol, llave, await cuerpo(request));
    // Si cambió su nombre (o razón social), la barra superior lo muestra al recargar
    await iniciarSesion({ id: sesion.id, rol: sesion.rol, nombre });
    return { rol: sesion.rol, perfil, nombre };
  });
}
