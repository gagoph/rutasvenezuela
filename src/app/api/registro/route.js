// Autor: Héctor Gago (C.I. 31.065.384) — P-02 Registro de visitante (REQ-CRUD-08)
//   POST /api/registro  { tipo_documento, num_documento, nombres, apellidos, correo, pais_origen,
//                         idioma, telefono_em, grupo_sang, accesibilidad: [{ tipo, especificacion }],
//                         contrasena }
// Crea el usuario y el visitante (como rol_anonimo) y deja iniciada su sesión.
// Responde { rol, nombre, destino }: el visitante entra a V-01 Explorar rutas con un aviso de bienvenida.
import { cuerpo, responder } from '@/lib/api';
import { DESTINO, iniciarSesion } from '@/lib/sesion';
import { exigirSinSesion } from '@/modulos/registro/permisos';
import { registrarVisitante } from '@/modulos/registro/consultas';

export function POST(request) {
  return responder(async () => {
    await exigirSinSesion();
    const sesion = await registrarVisitante(await cuerpo(request));
    await iniciarSesion(sesion);
    return { rol: sesion.rol, nombre: sesion.nombre, destino: `${DESTINO.visitante}?bienvenida=1` };
  }, 201);
}
