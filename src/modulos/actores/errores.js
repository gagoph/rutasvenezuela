// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: actores. Mensajes en español para las restricciones del bloque 1.
// lib/api.js (de Andrés) ya traduce los errores generales; aquí solo se agregan los
// nombres de NUESTRAS restricciones (CHECK, UNIQUE y PK) para que el mensaje sea claro.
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
};

/** Si el error es de una restricción conocida, lo cambia por uno con mensaje claro. */
export function traducirError(e) {
  const mensaje = MENSAJES[e?.constraint];
  if (mensaje && e.code === '23514') return new ErrorApi(mensaje, 400);
  if (mensaje && e.code === '23505') return new ErrorApi(mensaje, 409);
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
