// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: actores. Funciones que llaman a la base (solo del lado del servidor), siempre con parámetros $1, $2...
//
// Gestión de actores A-01 (CRUD-08 a 11: visitantes, guías, comercios, instituciones).
// Reglas que hay que respetar al guardar:
// - R29 y R28 son CONSTRAINT TRIGGER DEFERRED (07_logica_hector.sql): se revisan en el COMMIT.
//   Por eso el usuario, el actor y sus partes (accesibilidad, idiomas, horarios) se guardan
//   en UNA transacción: si algo falla, no queda nada a medias.
// - La contraseña se manda en texto normal: trg_usuario_cifrar_contrasena la cambia por su hash.
// - El identificador del actor (su llave primaria) no se cambia al editar.
import { ejecutar, transaccion } from '@/lib/db';
import { listar } from '@/lib/listado';
import { hora, invalido, noEncontrado, numero, texto } from '@/lib/api';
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
  await insertarAccesibilidad(c, tipo, numero, lista);
}

// Solo inserta: un visitante nuevo no tiene filas que borrar, y en el registro (P-02)
// rol_anonimo solo tiene INSERT sobre accesibilidad_visitante (08 sección 5).
async function insertarAccesibilidad(c, tipo, numero, lista) {
  for (const a of lista) {
    await c.query(
      `INSERT INTO accesibilidad_visitante (tipo_documento, num_documento, tipo, especificacion)
       VALUES ($1, $2, $3, $4)`, [tipo, numero, a.tipo, a.especificacion]);
  }
}

// opciones.rol: el registro de visitante (P-02) crea la cuenta como rol_anonimo,
// porque quien se registra todavía no tiene sesión.
export function crearVisitante(d, opciones = {}) {
  const tipo = texto(d.tipo_documento, 'Tipo de documento', { max: 10 });
  // Sin puntos ni espacios, igual que en el inicio de sesión: "18.456.789" es la cédula 18456789
  const doc = typeof d.num_documento === 'string' ? d.num_documento.replace(/[.\s]/g, '') : d.num_documento;
  const numero = identificador(doc, 'Número de documento', 20);
  const clave = contrasena(d.contrasena, { obligatoria: true });
  const v = datosVisitante(d);
  return conMensajes(() => transaccion(async (c) => {
    const idUsuario = await crearUsuario(c, clave);
    await c.query(
      `INSERT INTO visitante (tipo_documento, num_documento, nombres, apellidos, correo, pais_origen,
                              idioma, telefono_em, grupo_sang, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [tipo, numero, v.nombres, v.apellidos, v.correo, v.pais_origen, v.idioma, v.telefono_em, v.grupo_sang, idUsuario]);
    await insertarAccesibilidad(c, tipo, numero, v.accesibilidad);
    // id_usuario y nombre: con ellos el registro (P-02) inicia la sesión del visitante nuevo
    return { tipo_documento: tipo, num_documento: numero, id_usuario: idUsuario, nombre: `${v.nombres} ${v.apellidos}` };
  }, opciones));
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

// ============================== GUÍAS (CRUD-09) ==============================
// Llave: RTN + código de licencia. Idiomas y especialidades son atributos multivaluados
// (tablas idioma_guia y especialidad_guia). R28 exige al menos uno de cada uno; lo revisa
// la base al COMMIT (trg_guia_completo), por eso no se valida aquí.
// Las rutas donde trabaja (adscrito) se asignan desde el editor de rutas de Andrés.

// Idiomas y especialidades de cada guía, ya unidos en un texto ("español, inglés")
const DESDE_GUIA = `guia g
  CROSS JOIN LATERAL (SELECT string_agg(i.idioma, ', ' ORDER BY i.idioma) AS idiomas
                        FROM idioma_guia i
                       WHERE i.num_rtn = g.num_rtn AND i.cod_licencia = g.cod_licencia) li
  CROSS JOIN LATERAL (SELECT string_agg(e.especialidad, ', ' ORDER BY e.especialidad) AS especialidades
                        FROM especialidad_guia e
                       WHERE e.num_rtn = g.num_rtn AND e.cod_licencia = g.cod_licencia) le`;

export function listarGuias(params) {
  return listar(ejecutar, {
    select: `g.num_rtn, g.cod_licencia, g.nombres, g.apellidos, g.acreditacion_oficial, g.anos_trayectoria,
             g.tarifa_horaria, g.zona, li.idiomas, le.especialidades`,
    from: DESDE_GUIA,
    columnasBuscar: ['g.num_rtn', 'g.cod_licencia', 'g.nombres', 'g.apellidos', 'g.zona',
      'g.acreditacion_oficial', 'li.idiomas', 'le.especialidades'],
    // nombre que pide la tabla → expresión SQL
    columnasOrden: {
      num_rtn: 'g.num_rtn', nombres: 'g.nombres', apellidos: 'g.apellidos', zona: 'g.zona',
      anos_trayectoria: 'g.anos_trayectoria', tarifa_horaria: 'g.tarifa_horaria',
      idiomas: 'li.idiomas', especialidades: 'le.especialidades',
    },
    ordenDefecto: 'g.apellidos',
  }, params);
}

export async function obtenerGuia(rtn, licencia) {
  const { rows } = await ejecutar(
    `SELECT g.num_rtn, g.cod_licencia, g.nombres, g.apellidos, g.acreditacion_oficial, g.anos_trayectoria,
            g.tarifa_horaria, g.zona,
            COALESCE((SELECT json_agg(i.idioma ORDER BY i.idioma) FROM idioma_guia i
                       WHERE i.num_rtn = g.num_rtn AND i.cod_licencia = g.cod_licencia), '[]') AS idiomas,
            COALESCE((SELECT json_agg(e.especialidad ORDER BY e.especialidad) FROM especialidad_guia e
                       WHERE e.num_rtn = g.num_rtn AND e.cod_licencia = g.cod_licencia), '[]') AS especialidades
       FROM guia g
      WHERE g.num_rtn = $1 AND g.cod_licencia = $2`, [rtn, licencia]);
  if (rows.length === 0) throw noEncontrado('No se encontró el guía');
  return rows[0];
}

// Sugerencias para los chips: idiomas y especialidades que ya existen en la base
export async function opcionesGuias() {
  const [idiomas, especialidades] = await Promise.all([
    ejecutar('SELECT DISTINCT idioma AS v FROM idioma_guia ORDER BY 1'),
    ejecutar('SELECT DISTINCT especialidad AS v FROM especialidad_guia ORDER BY 1'),
  ]);
  return { idiomas: idiomas.rows.map((r) => r.v), especialidades: especialidades.rows.map((r) => r.v) };
}

// Lista de textos sin vacíos ni repetidos (sin importar mayúsculas)
function textos(v, nombre, max) {
  const vistos = new Set();
  const salida = [];
  for (const x of Array.isArray(v) ? v : []) {
    const t = String(x ?? '').trim();
    if (t === '' || vistos.has(t.toLowerCase())) continue;
    if (t.length > max) throw invalido(`Cada ${nombre} puede tener hasta ${max} caracteres`);
    vistos.add(t.toLowerCase());
    salida.push(t);
  }
  return salida;
}

function datosGuia(d) {
  return {
    nombres: texto(d.nombres, 'Nombres', { max: 60 }),
    apellidos: texto(d.apellidos, 'Apellidos', { max: 60 }),
    acreditacion_oficial: texto(d.acreditacion_oficial, 'Acreditación oficial', { max: 150 }),
    // Los mínimos (R4: >= 0, R5: > 0) los revisa la base con sus CHECK
    anos_trayectoria: numero(d.anos_trayectoria, 'Años de trayectoria', { entero: true }),
    tarifa_horaria: numero(d.tarifa_horaria, 'Tarifa horaria'),
    zona: texto(d.zona, 'Zona geográfica asignada', { max: 100 }),
    idiomas: textos(d.idiomas, 'idioma', 30),
    especialidades: textos(d.especialidades, 'especialidad', 60),
  };
}

// Reemplaza idiomas y especialidades. Al borrar, R28 no se queja todavía: se revisa al COMMIT,
// cuando ya están los nuevos.
async function guardarListasGuia(c, rtn, licencia, g) {
  await c.query('DELETE FROM idioma_guia WHERE num_rtn = $1 AND cod_licencia = $2', [rtn, licencia]);
  await c.query('DELETE FROM especialidad_guia WHERE num_rtn = $1 AND cod_licencia = $2', [rtn, licencia]);
  for (const idioma of g.idiomas) {
    await c.query('INSERT INTO idioma_guia (num_rtn, cod_licencia, idioma) VALUES ($1, $2, $3)', [rtn, licencia, idioma]);
  }
  for (const especialidad of g.especialidades) {
    await c.query('INSERT INTO especialidad_guia (num_rtn, cod_licencia, especialidad) VALUES ($1, $2, $3)',
      [rtn, licencia, especialidad]);
  }
}

export function crearGuia(d) {
  const rtn = identificador(d.num_rtn, 'N.º de RTN', 20);
  const licencia = identificador(d.cod_licencia, 'Código de licencia', 20);
  const clave = contrasena(d.contrasena, { obligatoria: true });
  const g = datosGuia(d);
  return conMensajes(() => transaccion(async (c) => {
    const idUsuario = await crearUsuario(c, clave);
    await c.query(
      `INSERT INTO guia (num_rtn, cod_licencia, nombres, apellidos, acreditacion_oficial, anos_trayectoria,
                         tarifa_horaria, zona, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [rtn, licencia, g.nombres, g.apellidos, g.acreditacion_oficial, g.anos_trayectoria, g.tarifa_horaria, g.zona, idUsuario]);
    await guardarListasGuia(c, rtn, licencia, g);
    return { num_rtn: rtn, cod_licencia: licencia };
  }));
}

export function actualizarGuia(rtn, licencia, d) {
  const clave = contrasena(d.contrasena, { obligatoria: false });
  const g = datosGuia(d);
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query(
      `UPDATE guia SET nombres = $3, apellidos = $4, acreditacion_oficial = $5, anos_trayectoria = $6,
              tarifa_horaria = $7, zona = $8
        WHERE num_rtn = $1 AND cod_licencia = $2
       RETURNING id_usuario`,
      [rtn, licencia, g.nombres, g.apellidos, g.acreditacion_oficial, g.anos_trayectoria, g.tarifa_horaria, g.zona]);
    if (rows.length === 0) throw noEncontrado('No se encontró el guía');
    await guardarListasGuia(c, rtn, licencia, g);
    await cambiarContrasena(c, rows[0].id_usuario, clave);
    return { num_rtn: rtn, cod_licencia: licencia };
  }));
}

// Idiomas, especialidades y adscripciones se borran solos (ON DELETE CASCADE).
// Si dirige experiencias o tiene recorridos/evaluaciones, la llave foránea lo impide.
export function eliminarGuia(rtn, licencia) {
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query(
      'DELETE FROM guia WHERE num_rtn = $1 AND cod_licencia = $2 RETURNING id_usuario', [rtn, licencia]);
    if (rows.length === 0) throw noEncontrado('No se encontró el guía');
    await c.query('DELETE FROM usuario WHERE id_usuario = $1', [rows[0].id_usuario]);
    return { eliminado: true };
  }));
}


// ============================== COMERCIOS (CRUD-10) ==============================
// Llave: RIF. Horario comercial: atributo multivaluado (horario_comercio).
// Reglas de la base que se ven aquí:
//   R5 aforo > 0 · R7 latitud/longitud · R14 distancia dentro del tramo (CHECK + trigger)
//   R15 razón social y permiso sanitario únicos · R16 un RIF no es comercio e institución a la vez
//   R6 día válido · R12 apertura < cierre · R13 horarios del mismo día sin solaparse
//   R28 al menos un horario (trigger DEFERRED: se revisa al COMMIT)

export const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export function listarComercios(params) {
  const categoria = (params.get('categoria') ?? '').trim();
  return listar(ejecutar, {
    select: `c.rif, c.razon_social, c.categoria_com, c.aforo, c.num_permiso_san, c.cod_via, c.num_tramo,
             c.distancia_inicio, v.nombre AS via_nombre,
             (SELECT count(*)::int FROM horario_comercio h WHERE h.rif = c.rif) AS horarios`,
    from: 'comercio c LEFT JOIN via v ON v.cod_via = c.cod_via',
    columnasBuscar: ['c.rif', 'c.razon_social', 'c.categoria_com', 'c.num_permiso_san', 'v.nombre'],
    columnasOrden: {
      rif: 'c.rif', razon_social: 'c.razon_social', categoria_com: 'c.categoria_com', aforo: 'c.aforo',
      num_permiso_san: 'c.num_permiso_san', via_nombre: 'v.nombre',
    },
    ordenDefecto: 'c.razon_social',
    // Filtro por categoría: el texto va como parámetro ($1), nunca dentro del SQL
    filtros: categoria ? [{ sql: 'c.categoria_com = ?', valor: categoria }] : [],
  }, params);
}

export async function obtenerComercio(rif) {
  const { rows } = await ejecutar(
    `SELECT c.rif, c.razon_social, c.categoria_com, c.aforo, c.num_permiso_san, c.cuenta_bancaria,
            c.latitud, c.longitud, c.elevacion, c.cod_via, c.num_tramo, c.distancia_inicio,
            COALESCE((SELECT json_agg(json_build_object('dia_semana', h.dia_semana,
                                                        'hora_apert', to_char(h.hora_apert, 'HH24:MI'),
                                                        'hora_cierr', to_char(h.hora_cierr, 'HH24:MI'))
                                      ORDER BY array_position($2::text[], h.dia_semana::text), h.hora_apert)
                        FROM horario_comercio h WHERE h.rif = c.rif), '[]') AS horarios
       FROM comercio c
      WHERE c.rif = $1`, [rif, DIAS_SEMANA]);
  if (rows.length === 0) throw noEncontrado('No se encontró el comercio');
  return rows[0];
}

// Categorías ya usadas (la lista es abierta, Decisión 42) más las sugeridas del diseño
export async function opcionesComercios() {
  const { rows } = await ejecutar('SELECT DISTINCT categoria_com AS v FROM comercio ORDER BY 1');
  const sugeridas = ['gastronomía', 'sanitario', 'alquiler de equipos', 'transporte especializado', 'artesanía', 'hospedaje'];
  return { categorias: [...new Set([...rows.map((r) => r.v), ...sugeridas])].sort((a, b) => a.localeCompare(b, 'es')) };
}

function datosComercio(d) {
  const horarios = (Array.isArray(d.horarios) ? d.horarios : []).map((h, i) => ({
    dia_semana: texto(h?.dia_semana, `Día del horario ${i + 1}`, { max: 10 }),
    hora_apert: hora(h?.hora_apert, `Apertura del horario ${i + 1}`),
    hora_cierr: hora(h?.hora_cierr, `Cierre del horario ${i + 1}`),
  }));
  return {
    razon_social: texto(d.razon_social, 'Razón social', { max: 150 }),
    categoria_com: texto(d.categoria_com, 'Categoría comercial', { max: 60 }).toLowerCase(),
    aforo: numero(d.aforo, 'Aforo', { entero: true }),                    // > 0: R5 en la base
    num_permiso_san: identificador(d.num_permiso_san, 'N.º de permiso sanitario', 30),
    cuenta_bancaria: texto(d.cuenta_bancaria, 'Cuenta bancaria', { max: 20 }),
    latitud: numero(d.latitud, 'Latitud'),                                // rango: R7 en la base
    longitud: numero(d.longitud, 'Longitud'),
    elevacion: numero(d.elevacion, 'Elevación'),
    cod_via: numero(d.cod_via, 'Vía', { entero: true }),
    num_tramo: numero(d.num_tramo, 'Tramo', { entero: true }),
    distancia_inicio: numero(d.distancia_inicio, 'Distancia desde el inicio del tramo'), // R14 en la base
    horarios,                                                             // al menos uno: R28 en la base
  };
}

// Reemplaza los horarios. Se insertan uno por uno: el trigger de R13 compara cada uno
// con los que ya entraron, así detecta también solapes dentro de la lista nueva.
async function guardarHorarios(c, rif, horarios) {
  await c.query('DELETE FROM horario_comercio WHERE rif = $1', [rif]);
  for (const h of horarios) {
    await c.query('INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr) VALUES ($1, $2, $3, $4)',
      [rif, h.dia_semana, h.hora_apert, h.hora_cierr]);
  }
}

const valoresComercio = (m) => [m.razon_social, m.categoria_com, m.aforo, m.num_permiso_san, m.cuenta_bancaria,
  m.latitud, m.longitud, m.elevacion, m.cod_via, m.num_tramo, m.distancia_inicio];

export function crearComercio(d) {
  const rif = identificador(d.rif, 'RIF', 15);
  const clave = contrasena(d.contrasena, { obligatoria: true });
  const m = datosComercio(d);
  return conMensajes(() => transaccion(async (c) => {
    const idUsuario = await crearUsuario(c, clave);
    await c.query(
      `INSERT INTO comercio (rif, razon_social, categoria_com, aforo, num_permiso_san, cuenta_bancaria,
                             latitud, longitud, elevacion, cod_via, num_tramo, distancia_inicio, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [rif, ...valoresComercio(m), idUsuario]);
    await guardarHorarios(c, rif, m.horarios);
    return { rif };
  }));
}

export function actualizarComercio(rif, d) {
  const clave = contrasena(d.contrasena, { obligatoria: false });
  const m = datosComercio(d);
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query(
      `UPDATE comercio SET razon_social = $2, categoria_com = $3, aforo = $4, num_permiso_san = $5,
              cuenta_bancaria = $6, latitud = $7, longitud = $8, elevacion = $9, cod_via = $10,
              num_tramo = $11, distancia_inicio = $12
        WHERE rif = $1
       RETURNING id_usuario`,
      [rif, ...valoresComercio(m)]);
    if (rows.length === 0) throw noEncontrado('No se encontró el comercio');
    await guardarHorarios(c, rif, m.horarios);
    await cambiarContrasena(c, rows[0].id_usuario, clave);
    return { rif };
  }));
}

// Los horarios se borran solos (ON DELETE CASCADE). Si promueve experiencias, ofrece servicios
// o validó credenciales, la llave foránea lo impide.
export function eliminarComercio(rif) {
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query('DELETE FROM comercio WHERE rif = $1 RETURNING id_usuario', [rif]);
    if (rows.length === 0) throw noEncontrado('No se encontró el comercio');
    await c.query('DELETE FROM usuario WHERE id_usuario = $1', [rows[0].id_usuario]);
    return { eliminado: true };
  }));
}


// ============================== INSTITUCIONES (CRUD-11) ==============================
// Llave: RIF institucional. Reglas de la base: R8 nivel de competencia, R15 denominación única,
// R16 un RIF no es institución y comercio a la vez (trigger en las dos tablas).

export const NIVELES_COMPETENCIA = ['nacional', 'estadal', 'municipal', 'parroquial'];

export function listarInstituciones(params) {
  const nivel = params.get('nivel_competencia');
  return listar(ejecutar, {
    select: `i.rif, i.denominacion_oficial, i.nivel_competencia, i.nombre_funcionario_enlace, i.decreto_adscripcion,
             (SELECT count(*)::int FROM incidencia n
               WHERE i.rif IN (n.rif_inst_rep, n.rif_inst_conf, n.rif_inst_cier)) AS incidencias`,
    from: 'institucion i',
    columnasBuscar: ['i.rif', 'i.denominacion_oficial', 'i.nombre_funcionario_enlace', 'i.decreto_adscripcion'],
    columnasOrden: {
      rif: 'i.rif', denominacion_oficial: 'i.denominacion_oficial', nivel_competencia: 'i.nivel_competencia',
      nombre_funcionario_enlace: 'i.nombre_funcionario_enlace',
    },
    ordenDefecto: 'i.denominacion_oficial',
    filtros: NIVELES_COMPETENCIA.includes(nivel) ? [{ sql: 'i.nivel_competencia = ?', valor: nivel }] : [],
  }, params);
}

export async function obtenerInstitucion(rif) {
  const { rows } = await ejecutar(
    `SELECT rif, denominacion_oficial, nivel_competencia, nombre_funcionario_enlace, decreto_adscripcion
       FROM institucion WHERE rif = $1`, [rif]);
  if (rows.length === 0) throw noEncontrado('No se encontró la institución');
  return rows[0];
}

function datosInstitucion(d) {
  return {
    denominacion_oficial: texto(d.denominacion_oficial, 'Denominación oficial', { max: 150 }),
    nivel_competencia: texto(d.nivel_competencia, 'Nivel de competencia', { max: 12 }), // R8 en la base
    nombre_funcionario_enlace: texto(d.nombre_funcionario_enlace, 'Funcionario enlace', { max: 120 }),
    decreto_adscripcion: texto(d.decreto_adscripcion, 'Decreto de adscripción', { max: 150 }),
  };
}

export function crearInstitucion(d) {
  const rif = identificador(d.rif, 'RIF institucional', 15);
  const clave = contrasena(d.contrasena, { obligatoria: true });
  const n = datosInstitucion(d);
  return conMensajes(() => transaccion(async (c) => {
    const idUsuario = await crearUsuario(c, clave);
    await c.query(
      `INSERT INTO institucion (rif, denominacion_oficial, nivel_competencia, nombre_funcionario_enlace,
                                decreto_adscripcion, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [rif, n.denominacion_oficial, n.nivel_competencia, n.nombre_funcionario_enlace, n.decreto_adscripcion, idUsuario]);
    return { rif };
  }));
}

export function actualizarInstitucion(rif, d) {
  const clave = contrasena(d.contrasena, { obligatoria: false });
  const n = datosInstitucion(d);
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query(
      `UPDATE institucion SET denominacion_oficial = $2, nivel_competencia = $3,
              nombre_funcionario_enlace = $4, decreto_adscripcion = $5
        WHERE rif = $1
       RETURNING id_usuario`,
      [rif, n.denominacion_oficial, n.nivel_competencia, n.nombre_funcionario_enlace, n.decreto_adscripcion]);
    if (rows.length === 0) throw noEncontrado('No se encontró la institución');
    await cambiarContrasena(c, rows[0].id_usuario, clave);
    return { rif };
  }));
}

// Su usuario se borra junto con ella (R29). Si reportó, confirmó o cerró incidencias, la llave foránea lo impide.
export function eliminarInstitucion(rif) {
  return conMensajes(() => transaccion(async (c) => {
    const { rows } = await c.query('DELETE FROM institucion WHERE rif = $1 RETURNING id_usuario', [rif]);
    if (rows.length === 0) throw noEncontrado('No se encontró la institución');
    await c.query('DELETE FROM usuario WHERE id_usuario = $1', [rows[0].id_usuario]);
    return { eliminado: true };
  }));
}
