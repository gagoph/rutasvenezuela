// Autor: Héctor Gago (C.I. 31.065.384) — V-11 "Dar de baja mi cuenta" (solo el visitante)
//   POST /api/perfil/baja  { contrasena }  → sp_dar_de_baja_visitante (07 paso 13) y cierra la sesión
import { cuerpo, responder } from '@/lib/api';
import { cerrarSesion } from '@/lib/sesion';
import { exigirPerfil } from '@/modulos/perfil/permisos';
import { darDeBaja } from '@/modulos/perfil/consultas';

export function POST(request) {
  return responder(async () => {
    const { sesion } = await exigirPerfil(['visitante'], 'Solo un visitante puede dar de baja su cuenta desde su perfil');
    const resultado = await darDeBaja(sesion.id, await cuerpo(request));
    await cerrarSesion();
    return resultado;
  });
}
