// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: actores. Mensajes en español para las restricciones del bloque 1.
// lib/api.js (de Andrés) ya traduce los errores generales; aquí solo se agregan los
// nombres de NUESTRAS restricciones (CHECK, UNIQUE, PK y FK) para que el mensaje sea claro.
import { ErrorApi } from '@/lib/api';

const MENSAJES = {
  // CHECK (error 23514)
  ck_visitante_tipo_documento: 'El tipo de documento debe ser cédula o pasaporte (Restricción 1)',
  ck_visitante_grupo_sang: 'El grupo sanguíneo debe ser A+, A-, B+, B-, AB+, AB-, O+ u O- (Restricción 2)',
  ck_accesibilidad_visitante_tipo: 'El tipo de accesibilidad debe ser física o sensorial (Restricción 3)',
  // Llave primaria y únicas (error 23505)
  pk_visitante: 'Ya existe un visitante con ese tipo y número de documento',
  pk_accesibilidad_visitante: 'Hay dos especificaciones de accesibilidad repetidas',
  uq_visitante_id_usuario: 'Ese usuario ya pertenece a otro visitante (Restricción 30)',
  // Guías
  ck_guia_anos_trayectoria: 'Los años de trayectoria no pueden ser negativos (Restricción 4)',
  ck_guia_tarifa_horaria: 'La tarifa horaria debe ser mayor que cero (Restricción 5)',
  pk_guia: 'Ya existe un guía con ese RTN y código de licencia',
  pk_idioma_guia: 'Hay un idioma repetido',
  pk_especialidad_guia: 'Hay una especialidad repetida',
  uq_guia_id_usuario: 'Ese usuario ya pertenece a otro guía (Restricción 30)',
  // Comercios
  pk_comercio: 'Ya existe un comercio con ese RIF',
  uq_comercio_razon_social: 'Ya existe un comercio con esa razón social (Restricción 15)',
  uq_comercio_num_permiso_san: 'Ese número de permiso sanitario ya pertenece a otro comercio (Restricción 15)',
  uq_comercio_id_usuario: 'Ese usuario ya pertenece a otro comercio (Restricción 30)',
  ck_comercio_aforo: 'El aforo debe ser mayor que cero (Restricción 5)',
  ck_comercio_latitud: 'La latitud debe estar entre -90 y 90 (Restricción 7)',
  ck_comercio_longitud: 'La longitud debe estar entre -180 y 180 (Restricción 7)',
  ck_comercio_distancia_inicio: 'La distancia desde el inicio del tramo no puede ser negativa (Restricción 14)',
  ck_horario_comercio_dia_semana: 'El día debe ser lunes, martes, miércoles, jueves, viernes, sábado o domingo (Restricción 6)',
  ck_horario_comercio_horas: 'En cada horario, la hora de apertura debe ser anterior a la de cierre (Restricción 12)',
  pk_horario_comercio: 'Hay dos horarios del mismo día con la misma hora de apertura',
  fk_comercio_tramo: 'El tramo seleccionado no existe',
  // Instituciones (R16 la da el trigger con su propio mensaje)
  pk_institucion: 'Ya existe una institución con ese RIF',
  uq_institucion_denominacion_oficial: 'Ya existe una institución con esa denominación oficial (Restricción 15)',
  uq_institucion_id_usuario: 'Ese usuario ya pertenece a otra institución (Restricción 30)',
  ck_institucion_nivel_competencia: 'El nivel de competencia debe ser nacional, estadal, municipal o parroquial (Restricción 8)',
  // Rutas a las que está adscrito un guía (G-01)
  pk_adscrito: 'Ya está adscrito a esa ruta',
  fk_adscrito_ruta: 'La ruta seleccionada no existe',
};

/** Si el error es de una restricción conocida, lo cambia por uno con mensaje claro. */
export function traducirError(e) {
  const mensaje = MENSAJES[e?.constraint];
  if (mensaje && e.code === '23514') return new ErrorApi(mensaje, 400);
  if (mensaje && e.code === '23505') return new ErrorApi(mensaje, 409);
  // Llave foránea al guardar (no al borrar: ese caso lo explica lib/api.js con la tabla que lo usa)
  if (mensaje && e.code === '23503' && !/update or delete/.test(e.message)) return new ErrorApi(mensaje, 400);
  return e; // los demás los traduce describirError() de lib/api.js
}

/** Ejecuta el trabajo y, si la base lo rechaza, lanza el error ya traducido. */
export async function conMensajes(trabajo) {
  try {
    return await trabajo();
  } catch (e) {
    throw traducirError(e);
  }
}
