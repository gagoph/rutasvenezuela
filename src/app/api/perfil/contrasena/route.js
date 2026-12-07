// Autor: Héctor Gago (C.I. 31.065.384) — CRUD-16: cambiar la contraseña desde "Mi perfil"
//   PUT /api/perfil/contrasena  { actual, nueva }  → sp_cambiar_contrasena comprueba la actual
import { cuerpo, responder } from '@/lib/api';
import { exigirPerfil } from '@/modulos/perfil/permisos';
import { cambiarContrasena } from '@/modulos/perfil/consultas';

export function PUT(request) {
  return responder(async () => {
    const { sesion } = await exigirPerfil();
    return cambiarContrasena(sesion.id, await cuerpo(request));
  });
}
