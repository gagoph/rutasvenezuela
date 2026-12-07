// Autor: Héctor Gago (C.I. 31.065.384)
// Sesión del actor que inició sesión y rol de la base con el que se consulta.
//
// La sesión se guarda en una cookie con este formato:  <datos en base64url>.<firma>
//   datos = { id, rol, nombre, exp }   (rol: visitante, guia, comercio, institucion o administrador)
//   firma = HMAC-SHA256 de los datos con SESSION_SECRET (.env.local)
// Si alguien cambia la cookie a mano (por ejemplo, para ponerse rol "institucion"), la firma
// ya no coincide y la sesión se descarta. La cookie es httpOnly: el JavaScript del navegador
// no la puede leer.
//
// Solo se usa del lado del servidor (rutas de API, layouts y páginas de servidor, lib/db.js).
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const NOMBRE_COOKIE = 'rv_sesion';
const DURACION_SEGUNDOS = 8 * 60 * 60; // 8 horas

/** Rol de PostgreSQL (db/08_seguridad_hector.sql) que corresponde a cada actor. */
export const ROL_BD = {
  visitante: 'rol_visitante',
  guia: 'rol_guia',
  comercio: 'rol_comercio',
  institucion: 'rol_institucion',
  administrador: 'rol_admin',
};
export const ROL_SIN_SESION = 'rol_anonimo';

/** Nombre del actor para mostrar en pantalla. */
export const NOMBRE_ROL = {
  visitante: 'Visitante',
  guia: 'Guía',
  comercio: 'Comercio',
  institucion: 'Institución',
  administrador: 'Administrador',
};

/** Pantalla a la que entra cada actor después de iniciar sesión. */
export const DESTINO = {
  visitante: '/consultas/rutas-por-region', // V-01 Explorar rutas
  guia: '/experiencias',                    // GC-01 Experiencias promocionales
  comercio: '/experiencias',                // GC-01 Experiencias promocionales
  institucion: '/incidencias',              // I-08 Bandeja de incidencias
  administrador: '/visitantes',             // A-01 Gestión de actores
};

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    throw new Error('Falta SESSION_SECRET en .env.local (texto aleatorio de al menos 16 caracteres)');
  }
  return s;
}

function firmar(texto) {
  return createHmac('sha256', secreto()).update(texto).digest('base64url');
}

/** Convierte los datos de la sesión en el valor de la cookie (datos.firma). */
export function codificarSesion({ id, rol, nombre }) {
  const exp = Math.floor(Date.now() / 1000) + DURACION_SEGUNDOS;
  const datos = Buffer.from(JSON.stringify({ id, rol, nombre, exp })).toString('base64url');
  return `${datos}.${firmar(datos)}`;
}

/** Devuelve { id, rol, nombre } si la cookie es válida y no venció; si no, null. */
export function decodificarSesion(valor) {
  if (typeof valor !== 'string') return null;
  const [datos, firma, sobra] = valor.split('.');
  if (!datos || !firma || sobra !== undefined) return null;

  const esperada = Buffer.from(firmar(datos));
  const recibida = Buffer.from(firma);
  // timingSafeEqual compara sin dar pistas por el tiempo que tarda
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;

  try {
    const { id, rol, nombre, exp } = JSON.parse(Buffer.from(datos, 'base64url').toString());
    if (!ROL_BD[rol] || typeof exp !== 'number' || exp < Date.now() / 1000) return null;
    return { id, rol, nombre };
  } catch {
    return null;
  }
}

/** Sesión del actor que hace la petición, o null si no hay sesión. */
export async function leerSesion() {
  const almacen = await cookies();
  return decodificarSesion(almacen.get(NOMBRE_COOKIE)?.value);
}

/** Guarda la sesión. Solo funciona en rutas de API y Server Actions (no en páginas). */
export async function iniciarSesion({ id, rol, nombre }) {
  const almacen = await cookies();
  almacen.set(NOMBRE_COOKIE, codificarSesion({ id, rol, nombre }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACION_SEGUNDOS,
  });
}

/** Borra la sesión (cerrar sesión). */
export async function cerrarSesion() {
  const almacen = await cookies();
  almacen.delete(NOMBRE_COOKIE);
}

/**
 * Rol de la base con el que se ejecutan las consultas de esta petición:
 * el del actor con sesión, o rol_anonimo si no hay sesión.
 * Fuera de una petición (sin cookies disponibles) también devuelve rol_anonimo.
 */
export async function rolActual() {
  try {
    const sesion = await leerSesion();
    return sesion ? ROL_BD[sesion.rol] : ROL_SIN_SESION;
  } catch {
    return ROL_SIN_SESION;
  }
}
