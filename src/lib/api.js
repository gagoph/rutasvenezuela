// Autor: Andrés Castellanos (C.I. 30.990.283)
// Utilidades para las rutas de API: validación de datos y traducción de errores de la base
// (CHECK, triggers, llaves foráneas) a respuestas JSON con mensajes claros en español.

export class ErrorApi extends Error {
  constructor(mensaje, estado = 400) {
    super(mensaje);
    this.estado = estado;
  }
}
export const invalido = (m) => new ErrorApi(m, 400);
export const noEncontrado = (m = 'No se encontró el registro') => new ErrorApi(m, 404);

// ---- validación ----
export function texto(v, nombre, { opcional = false, max = 200 } = {}) {
  if (v === undefined || v === null || String(v).trim() === '') {
    if (opcional) return null;
    throw invalido(`El campo "${nombre}" es obligatorio`);
  }
  const t = String(v).trim();
  if (t.length > max) throw invalido(`El campo "${nombre}" no puede superar ${max} caracteres`);
  return t;
}

export function numero(v, nombre, { entero = false, min, max, opcional = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (opcional) return null;
    throw invalido(`El campo "${nombre}" es obligatorio`);
  }
  const n = Number(v);
  if (!Number.isFinite(n)) throw invalido(`El campo "${nombre}" debe ser un número`);
  if (entero && !Number.isInteger(n)) throw invalido(`El campo "${nombre}" debe ser un número entero`);
  if (min !== undefined && n < min) throw invalido(`El campo "${nombre}" debe ser mayor o igual a ${min}`);
  if (max !== undefined && n > max) throw invalido(`El campo "${nombre}" debe ser menor o igual a ${max}`);
  return n;
}

export function hora(v, nombre) {
  const t = texto(v, nombre);
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(t)) throw invalido(`El campo "${nombre}" debe tener formato HH:MM`);
  return t;
}

export function lista(v, nombre, { minimo = 0 } = {}) {
  const a = Array.isArray(v) ? v : [];
  if (a.length < minimo) throw invalido(`"${nombre}" debe tener al menos ${minimo} elemento(s)`);
  return a;
}

// ---- mensajes de las reglas de dominio (restricciones CHECK) ----
const MENSAJES_CK = {
  ck_via_tipo: 'El tipo de vía debe ser calle, avenida, bulevar, caminería, sendero o puente',
  ck_nodo_latitud: 'La latitud debe estar entre -90 y 90',
  ck_nodo_longitud: 'La longitud debe estar entre -180 y 180',
  ck_tramo_longitud: 'La longitud del tramo debe ser positiva',
  ck_tramo_estructura: 'La estructura del tramo debe ser a nivel, escalinata o puente',
  ck_tramo_estado: 'El estado del tramo debe ser habilitado o cierre total por mantenimiento',
  ck_tramo_nodos_distintos: 'El nodo inicial y el final del tramo deben ser distintos',
  ck_modo_permitido_tramo_modo: 'Modo de recorrido inválido (a pie, bicicleta, transporte público o vehículo adaptado)',
  ck_parada_latitud: 'La latitud debe estar entre -90 y 90',
  ck_parada_longitud: 'La longitud debe estar entre -180 y 180',
  ck_parada_frecuencia: 'La frecuencia promedio debe ser positiva',
  ck_parada_aforo: 'El aforo máximo debe ser positivo',
  ck_parada_tarifa: 'La tarifa básica no puede ser negativa',
  ck_parada_modalidad: 'La modalidad debe ser metro, autobús urbano, embarcadero o transporte por cable',
  ck_parada_disponibilidad: 'El estado de disponibilidad debe ser activa, en mantenimiento o fuera de servicio',
  ck_parada_accesibilidad: 'El nivel de accesibilidad debe ser nula, parcial o total',
  ck_parada_horario: 'La hora de apertura debe ser anterior a la hora de cierre',
  ck_ruta_duracion: 'La duración estimada debe ser positiva',
  ck_ruta_dificultad: 'El nivel de dificultad debe estar entre 1 y 5',
  ck_preferencia_transporte_modo: 'Modo de transporte inválido (a pie, bicicleta, transporte público o vehículo adaptado)',
  ck_paso_ruta_orden: 'El orden de un paso debe ser mayor o igual a 1',
  ck_paso_ruta_hito_o_parada: 'Cada paso debe ser un hito o una parada, no ambos',
  ck_paso_ruta_primero_hito: 'El primer paso de la ruta debe ser un hito',
};

// Convierte cualquier error en { estado, mensaje }
export function describirError(e) {
  if (e instanceof ErrorApi) return { estado: e.estado, mensaje: e.message };
  switch (e?.code) {
    case 'P0001': // RAISE EXCEPTION de nuestros triggers
      return { estado: 400, mensaje: e.message };
    case '23514':
      return { estado: 400, mensaje: MENSAJES_CK[e.constraint] ?? `El dato no cumple la regla ${e.constraint}` };
    case '23505':
      return { estado: 409, mensaje: 'Ya existe un registro con esos datos' };
    case '23503': {
      const tabla = /table "(\w+)"/.exec(e.detail ?? '')?.[1];
      return /update or delete/.test(e.message)
        ? { estado: 409, mensaje: `No se puede eliminar: el registro está en uso${tabla ? ` (tabla ${tabla})` : ''}` }
        : { estado: 400, mensaje: 'Hace referencia a un registro que no existe' };
    }
    case '23502':
      return { estado: 400, mensaje: `Falta un dato obligatorio${e.column ? `: ${e.column}` : ''}` };
    case '22P02': case '22007': case '22003': case '22008': case '22023':
      return { estado: 400, mensaje: 'Algún dato tiene un formato inválido' };
    default:
      console.error(e);
      return { estado: 500, mensaje: 'Error interno del servidor' };
  }
}

// Envuelve el cuerpo de una ruta de API: devuelve JSON y traduce los errores.
export async function responder(funcion, estadoExito = 200) {
  try {
    return Response.json(await funcion(), { status: estadoExito });
  } catch (e) {
    const { estado, mensaje } = describirError(e);
    return Response.json({ error: mensaje }, { status: estado });
  }
}

export async function cuerpo(request) {
  try {
    return await request.json();
  } catch {
    throw invalido('El cuerpo de la petición no es un JSON válido');
  }
}
