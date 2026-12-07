// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: perfil. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
//
// Reutiliza las consultas de la gestión de actores (A-01, modulos/actores/consultas.js): el perfil
// guarda los mismos datos con las mismas validaciones y reglas de la base (R28 idiomas y horarios,
// R13 solapes, R14 distancia en el tramo, R15 únicos...). La diferencia es quién lo hace: aquí el
// propio actor, con su rol (rol_visitante, rol_guia, rol_comercio o rol_institucion, 08 sección 5).
// La llave del actor siempre viene de la sesión (permisos.js).
import { ejecutar } from '@/lib/db';
import { invalido, noEncontrado, texto } from '@/lib/api';
import {
  obtenerVisitante, actualizarVisitante, obtenerGuia, actualizarGuia,
  obtenerComercio, actualizarComercio, obtenerInstitucion, actualizarInstitucion,
} from '@/modulos/actores/consultas';
import { conMensajes } from '@/modulos/actores/errores';

// ---------- datos del perfil ----------

export function obtenerPerfil(rol, llave) {
  switch (rol) {
    case 'visitante': return obtenerVisitante(llave.tipo_documento, llave.num_documento);
    case 'guia': return obtenerGuia(llave.num_rtn, llave.cod_licencia);
    case 'comercio': return obtenerComercio(llave.rif);
    default: return obtenerInstitucion(llave.rif);
  }
}

/** Nombre que se muestra en la barra superior (el mismo que arma fn_login). */
function nombreDe(rol, p) {
  if (rol === 'visitante' || rol === 'guia') return `${p.nombres} ${p.apellidos}`;
  return rol === 'comercio' ? p.razon_social : p.denominacion_oficial;
}

/**
 * Guarda los datos del perfil y devuelve { perfil, nombre }.
 * La contraseña NO se cambia aquí (va vacía = "no cambiarla"): tiene su propia sección,
 * que pide la contraseña actual (sp_cambiar_contrasena).
 */
export async function guardarPerfil(rol, llave, datos) {
  const d = { ...datos, contrasena: '' };
  if (rol === 'visitante') await actualizarVisitante(llave.tipo_documento, llave.num_documento, d);
  else if (rol === 'guia') await actualizarGuia(llave.num_rtn, llave.cod_licencia, d);
  else if (rol === 'comercio') await actualizarComercio(llave.rif, d);
  else await actualizarInstitucion(llave.rif, d);
  const perfil = await obtenerPerfil(rol, llave);
  return { perfil, nombre: nombreDe(rol, perfil) };
}

// ---------- contraseña y baja ----------

// La contraseña no se recorta: un espacio también es parte de ella.
function clave(v, nombre) {
  const c = typeof v === 'string' ? v : '';
  if (c === '') throw invalido(`El campo "${nombre}" es obligatorio`);
  if (c.length > 72) throw invalido(`La contraseña puede tener hasta 72 caracteres`); // límite de bcrypt
  return c;
}

/** CRUD-16: cambia la contraseña del usuario de la sesión. La base comprueba la actual. */
export async function cambiarContrasena(idUsuario, d) {
  const actual = clave(d.actual, 'Contraseña actual');
  const nueva = clave(d.nueva, 'Nueva contraseña');
  if (nueva.length < 8) throw invalido('La nueva contraseña debe tener al menos 8 caracteres');
  if (nueva === actual) throw invalido('La nueva contraseña debe ser distinta de la actual');
  await ejecutar('CALL sp_cambiar_contrasena($1, $2, $3)', [idUsuario, actual, nueva]);
  return { ok: true };
}

/**
 * V-11 "Dar de baja mi cuenta": sp_dar_de_baja_visitante (07 paso 13) comprueba la contraseña,
 * revisa que no tenga credenciales, incidencias reportadas ni rutas dinámicas y borra el
 * visitante y su usuario.
 */
export async function darDeBaja(idUsuario, d) {
  const contrasena = clave(d.contrasena, 'Contraseña');
  await ejecutar('CALL sp_dar_de_baja_visitante($1, $2)', [idUsuario, contrasena]);
  return { eliminado: true };
}

// ---------- G-01: rutas a las que está adscrito el guía ----------
// adscrito (relación M:N guía–ruta). Al quitar una, R51 (05, de Samuel) no deja si el guía dirige
// una experiencia en esa ruta: es un trigger DEFERRED, su mensaje llega al COMMIT.

/** Rutas adscritas (con las experiencias que dirige en cada una) y rutas fijas para agregar. */
export async function adscripcionesGuia({ num_rtn, cod_licencia }) {
  const [adscritas, disponibles] = await Promise.all([
    ejecutar(
      `SELECT a.nombre_estado, a.nombre_municipio, a.nombre_ruta,
              (f.nombre_ruta IS NOT NULL) AS fija, r.duracion_estimada, r.nivel_dificultad,
              (SELECT count(*)::int FROM adscrito o
                WHERE (o.nombre_estado, o.nombre_municipio, o.nombre_ruta)
                    = (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)) AS guias,
              COALESCE((SELECT json_agg(e.titulo ORDER BY e.titulo)
                          FROM experiencia e
                         WHERE (e.num_rtn_guia, e.cod_licencia_guia) = (a.num_rtn, a.cod_licencia)
                           AND (e.estado_ruta, e.municipio_ruta, e.nombre_ruta)
                             = (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)), '[]') AS experiencias
         FROM adscrito a
         JOIN ruta r ON (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                      = (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)
         LEFT JOIN fija f ON (f.nombre_estado, f.nombre_municipio, f.nombre_ruta)
                           = (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)
        WHERE a.num_rtn = $1 AND a.cod_licencia = $2
        ORDER BY a.nombre_ruta, a.nombre_estado, a.nombre_municipio`, [num_rtn, cod_licencia]),
    // Solo rutas fijas: las dinámicas son personales del visitante que las creó
    ejecutar(
      `SELECT f.nombre_estado, f.nombre_municipio, f.nombre_ruta
         FROM fija f
        WHERE NOT EXISTS (SELECT 1 FROM adscrito a
                           WHERE a.num_rtn = $1 AND a.cod_licencia = $2
                             AND (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)
                               = (f.nombre_estado, f.nombre_municipio, f.nombre_ruta))
        ORDER BY f.nombre_estado, f.nombre_municipio, f.nombre_ruta`, [num_rtn, cod_licencia]),
  ]);
  return { adscritas: adscritas.rows, disponibles: disponibles.rows };
}

function rutaDe(d) {
  return {
    nombre_estado: texto(d?.nombre_estado, 'Estado de la ruta', { max: 100 }),
    nombre_municipio: texto(d?.nombre_municipio, 'Municipio de la ruta', { max: 100 }),
    nombre_ruta: texto(d?.nombre_ruta, 'Nombre de la ruta', { max: 120 }),
  };
}

export async function agregarAdscripcion({ num_rtn, cod_licencia }, d) {
  const r = rutaDe(d);
  const { rows } = await ejecutar(
    'SELECT 1 FROM fija WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_ruta = $3',
    [r.nombre_estado, r.nombre_municipio, r.nombre_ruta]);
  if (rows.length === 0) {
    throw invalido('Solo puede adscribirse a una ruta fija existente (las rutas dinámicas son de cada visitante)');
  }
  return conMensajes(async () => {
    await ejecutar(
      `INSERT INTO adscrito (num_rtn, cod_licencia, nombre_estado, nombre_municipio, nombre_ruta)
       VALUES ($1, $2, $3, $4, $5)`, [num_rtn, cod_licencia, r.nombre_estado, r.nombre_municipio, r.nombre_ruta]);
    return r;
  });
}

export async function quitarAdscripcion({ num_rtn, cod_licencia }, d) {
  const r = rutaDe(d);
  return conMensajes(async () => {
    const { rowCount } = await ejecutar(
      `DELETE FROM adscrito
        WHERE num_rtn = $1 AND cod_licencia = $2
          AND nombre_estado = $3 AND nombre_municipio = $4 AND nombre_ruta = $5`,
      [num_rtn, cod_licencia, r.nombre_estado, r.nombre_municipio, r.nombre_ruta]);
    if (rowCount === 0) throw noEncontrado('No está adscrito a esa ruta');
    return { eliminado: true };
  });
}
