// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: actores. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
//
// Gestión de actores A-01 (CRUD-08 a 11). Reglas que hay que respetar al guardar:
// - R29 y R28 son CONSTRAINT TRIGGER DEFERRED (07_logica_hector.sql): se revisan en el COMMIT.
//   Por eso el usuario, el actor y sus partes (accesibilidad, idiomas, horarios) se guardan
//   en UNA transacción: si algo falla, no queda nada a medias.
// - La contraseña se manda en texto normal: trg_usuario_cifrar_contrasena la cambia por su hash.
// - El identificador del actor (su llave primaria) no se cambia al editar.
import { ejecutar, transaccion } from '@/lib/db';
import { listar } from '@/lib/listado';
import { invalido, noEncontrado, texto } from '@/lib/api';
import { conMensajes } from './errores';

// ---------- utilidades ----------

// Los identificadores se guardan en mayúsculas (pasaporte c4f7k21 → C4F7K21)
const identificador = (v, nombre, max) => texto(v, nombre, { max }).toUpperCase();

// Contraseña: obligatoria al crear; al editar, vacía significa "no cambiarla". No se recorta.
function contrasena(v, { obligatoria }) {
  const c = typeof v === 'string' ? v : '';
  if (c === '' && obligatoria) throw invalido('El campo "Contraseña" es obligatorio');
  return c === '' ? null : c;
}

// Crea el usuario y devuelve su id. rol_admin solo puede leer id_usuario (no la contraseña).
async function crearUsuario(c, clave) {
  const { rows } = await c.query('INSERT INTO usuario (contrasena) VALUES ($1) RETURNING id_usuario', [clave]);
  return rows[0].id_usuario;
}

async function cambiarContrasena(c, idUsuario, clave) {
  if (clave) await c.query('UPDATE usuario SET contrasena = $1 WHERE id_usuario = $2', [clave, idUsuario]);
}

// ============================== VISITANTES (CRUD-08) ==============================

export const TIPOS_DOCUMENTO = ['cédula', 'pasaporte'];

export function listarVisitantes(params) {
  const tipo = params.get('tipo_documento');
  return listar(ejecutar, {
    select: `tipo_documento, num_documento, nombres, apellidos, correo, pais_origen, idioma,
             telefono_em, grupo_sang,
             (SELECT count(*)::int FROM accesibilidad_visitante a
               WHERE a.tipo_documento = v.tipo_documento AND a.num_documento = v.num_documento) AS accesibilidad`,
    from: 'visitante v',
    columnasBuscar: ['num_documento', 'nombres', 'apellidos', 'correo', 'pais_origen', 'idioma'],
    columnasOrden: ['tipo_documento', 'num_documento', 'nombres', 'apellidos', 'correo',
      'pais_origen', 'idioma', 'grupo_sang'],
    ordenDefecto: 'apellidos',
    // Filtro opcional: solo se acepta un valor de la lista; cualquier otro se ignora
    filtros: TIPOS_DOCUMENTO.includes(tipo) ? [{ sql: 'tipo_documento = ?', valor: tipo }] : [],
  }, params);
}

export async function obtenerVisitante(tipo, numero) {
  const { rows } = await ejecutar(
    `SELECT v.tipo_documento, v.num_documento, v.nombres, v.apellidos, v.correo, v.pais_origen,
            v.idioma, v.telefono_em, v.grupo_sang,
            COALESCE((SELECT json_agg(json_build_object('tipo', a.tipo, 'especificacion', a.especificacion)
                                      ORDER BY a.tipo, a.especificacion)
                        FROM accesibilidad_visitante a
                       WHERE a.tipo_documento = v.tipo_documento AND a.num_documento = v.num_documento),
                     '[]') AS accesibilidad
       FROM visitante v
      WHERE v.tipo_documento = $1 AND v.num_documento = $2`, [tipo, numero]);
  if (rows.length === 0) throw noEncontrado('No se encontró el visitante');
  return rows[0];
}

// Valida y ordena los datos del formulario. Las listas cerradas (tipo de documento,
// grupo sanguíneo, tipo de accesibilidad) las revisa la base con sus CHECK (R1, R2, R3).
function datosVisitante(d) {
  const correo = texto(d.correo, 'Correo electrónico', { max: 120 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw invalido('El correo electrónico no es válido');
  const accesibilidad = (Array.isArray(d.accesibilidad) ? d.accesibilidad : [])
    .filter((a) => a && String(a.especificacion ?? '').trim() !== '')
    .map((a) => ({
      tipo: texto(a.tipo, 'Tipo de accesibilidad', { max: 10 }),
      especificacion: texto(a.especificacion, 'Especificación de accesibilidad', { max: 100 }),
    }));
  return {
    nombres: texto(d.nombres, 'Nombres', { max: 60 }),
    apellidos: texto(d.apellidos, 'Apellidos', { max: 60 }),
    correo,
    pais_origen: texto(d.pais_origen, 'País de origen', { max: 60 }),
    idioma: texto(d.idioma, 'Idioma nativo', { max: 30 }),
    telefono_em: texto(d.telefono_em, 'Teléfono de emergencia', { max: 20 }),
    grupo_sang: texto(d.grupo_sang, 'Grupo sanguíneo', { max: 3 }),
    accesibilidad,
  };
}

async function guardarAccesibilidad(c, tipo, numero, lista) {
  await c.query('DELETE FROM accesibilidad_visitante WHERE tipo_documento = $1 AND num_documento = $2', [tipo, numero]);
  for (const a of lista) {
    await c.query(
      `INSERT INTO accesibilidad_visitante (tipo_documento, num_documento, tipo, especificacion)
       VALUES ($1, $2, $3, $4)`, [tipo, numero, a.tipo, a.especificacion]);
  }
}

export function crearVisitante(d) {
  const tipo = texto(d.tipo_documento, 'Tipo de documento', { max: 10 });
  const numero = identificador(d.num_documento, 'Número de documento', 20);
  const clave = contrasena(d.contrasena, { obligatoria: true });
  const v = datosVisitante(d);
  return conMensajes(() => transaccion(async (c) => {
    const idUsuario = await crearUsuario(c, clave);
    await c.query(
      `INSERT INTO visitante (tipo_documento, num_documento, nombres, apellidos, correo, pais_origen,
                              idioma, telefono_em, grupo_sang, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [tipo, numero, v.nombres, v.apellidos, v.correo, v.pais_origen, v.idioma, v.telefono_em, v.grupo_sang, idUsuario]);
    await guardarAccesibilidad(c, tipo, numero, v.accesibilidad);
    return { tipo_documento: tipo, num_documento: numero };
  }));
}

export function actualizarVisitante(tipo, numero, d) {
  const clave = contrasena(d.contrasena, { obligatoria: false });
  const v = datosVisitante(d);
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query(
      `UPDATE visitante SET nombres = $3, apellidos = $4, correo = $5, pais_origen = $6, idioma = $7,
              telefono_em = $8, grupo_sang = $9
        WHERE tipo_documento = $1 AND num_documento = $2
       RETURNING id_usuario`,
      [tipo, numero, v.nombres, v.apellidos, v.correo, v.pais_origen, v.idioma, v.telefono_em, v.grupo_sang]);
    if (rows.length === 0) throw noEncontrado('No se encontró el visitante');
    await guardarAccesibilidad(c, tipo, numero, v.accesibilidad);
    await cambiarContrasena(c, rows[0].id_usuario, clave);
    return { tipo_documento: tipo, num_documento: numero };
  }));
}

// Borra el visitante y su usuario juntos (R29: un usuario no puede quedar sin actor).
// Su accesibilidad se borra sola (ON DELETE CASCADE). Si tiene recorridos, credenciales o
// incidencias reportadas, la llave foránea lo impide y se informa la tabla.
export function eliminarVisitante(tipo, numero) {
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query(
      'DELETE FROM visitante WHERE tipo_documento = $1 AND num_documento = $2 RETURNING id_usuario',
      [tipo, numero]);
    if (rows.length === 0) throw noEncontrado('No se encontró el visitante');
    await c.query('DELETE FROM usuario WHERE id_usuario = $1', [rows[0].id_usuario]);
    return { eliminado: true };
  }));
}
