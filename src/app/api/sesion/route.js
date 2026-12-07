// Autor: Héctor Gago (C.I. 31.065.384)
// Inicio y cierre de sesión de los actores (REQ-CRUD-16).
//   POST   /api/sesion  → inicia sesión. Cuerpo: { tipo, id1, id2, contrasena }
//                          visitante: id1 = tipo de documento, id2 = número de documento
//                          guia: id1 = RTN, id2 = código de licencia
//                          comercio / institucion: id1 = RIF
//                          administrador: id1 = usuario (ADMIN_USUARIO de .env.local)
//   GET    /api/sesion  → sesión actual ({ sesion: null } si no hay)
//   DELETE /api/sesion  → cierra la sesión
//
// La contraseña se comprueba en la base con fn_login (db/07_logica_hector.sql), que se
// ejecuta con rol_anonimo: la app nunca lee la columna contrasena.
import { timingSafeEqual } from 'node:crypto';
import { consultar } from '@/lib/db';
import { ErrorApi, cuerpo, invalido, responder, texto } from '@/lib/api';
import { DESTINO, cerrarSesion, iniciarSesion, leerSesion } from '@/lib/sesion';

const TIPOS = ['visitante', 'guia', 'comercio', 'institucion', 'administrador'];
// Mismo mensaje para identificador o contraseña incorrectos: no damos pistas.
const DATOS_INCORRECTOS = 'Los datos de acceso no son correctos.';

// Compara dos textos sin que el tiempo de respuesta revele cuántos caracteres coinciden.
function iguales(a, b) {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Valida los datos de acceso y devuelve { id, rol, nombre } o lanza un error 401. */
async function autenticar(datos) {
  const tipo = texto(datos.tipo, 'Tipo de usuario', { max: 20 });
  if (!TIPOS.includes(tipo)) throw invalido('Tipo de usuario no válido');

  // La contraseña no se recorta: un espacio también es parte de ella.
  const contrasena = typeof datos.contrasena === 'string' ? datos.contrasena : '';
  if (contrasena === '') throw invalido('El campo "Contraseña" es obligatorio');

  if (tipo === 'administrador') {
    const usuario = texto(datos.id1, 'Usuario', { max: 50 });
    if (!process.env.ADMIN_USUARIO || !process.env.ADMIN_CONTRASENA) {
      throw new ErrorApi('Falta ADMIN_USUARIO o ADMIN_CONTRASENA en .env.local', 500);
    }
    // & (no &&): compara las dos cosas siempre, así el tiempo no dice cuál falló
    const ok = iguales(usuario, process.env.ADMIN_USUARIO) & iguales(contrasena, process.env.ADMIN_CONTRASENA);
    if (!ok) throw new ErrorApi(DATOS_INCORRECTOS, 401);
    return { id: 0, rol: 'administrador', nombre: 'Administrador del sistema' };
  }

  let id1;
  let id2 = null;
  if (tipo === 'visitante') {
    id1 = texto(datos.id1, 'Tipo de documento', { max: 10 });
    // "18.456.789" y "18456789" son la misma cédula
    id2 = texto(datos.id2, 'Número de documento', { max: 20 }).replace(/[.\s]/g, '').toUpperCase();
  } else if (tipo === 'guia') {
    id1 = texto(datos.id1, 'N.º de RTN', { max: 20 }).toUpperCase();
    id2 = texto(datos.id2, 'Código de licencia', { max: 20 }).toUpperCase();
  } else {
    id1 = texto(datos.id1, 'RIF', { max: 15 }).toUpperCase();
  }

  const [fila] = await consultar(
    'SELECT id_usuario, rol, nombre FROM fn_login($1, $2, $3, $4)',
    [tipo, id1, id2, contrasena],
    { rol: 'rol_anonimo' },
  );
  if (!fila) throw new ErrorApi(DATOS_INCORRECTOS, 401);
  return { id: fila.id_usuario, rol: fila.rol, nombre: fila.nombre };
}

export async function POST(request) {
  return responder(async () => {
    const sesion = await autenticar(await cuerpo(request));
    await iniciarSesion(sesion);
    return { rol: sesion.rol, nombre: sesion.nombre, destino: DESTINO[sesion.rol] };
  });
}

export async function GET() {
  return responder(async () => ({ sesion: await leerSesion() }));
}

export async function DELETE() {
  return responder(async () => {
    await cerrarSesion();
    return { ok: true };
  });
}
