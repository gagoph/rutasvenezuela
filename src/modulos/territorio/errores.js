// Autor: Samuel Sangroni (C.I. 30.849.206)
// Traduce restricciones CHECK y errores de permisos del Bloque 2 sin modificar src/lib/api.js.
import { describirError } from '@/lib/api';

const MENSAJES_CK_BLOQUE2 = {
  ck_hito_estado_operativo: 'El estado operativo debe ser disponible, en restauración, clausurado temporalmente o cerrado permanentemente',
  ck_hito_latitud: 'La latitud del hito debe estar entre -90 y 90',
  ck_hito_longitud: 'La longitud del hito debe estar entre -180 y 180',
  ck_horario_hito_dia: 'El día de la semana no es válido',
  ck_horario_hito_horas: 'La hora de apertura debe ser anterior a la hora de cierre',
  ck_evento_fechas: 'La fecha y hora de fin del evento debe ser posterior al inicio',
  ck_punto_anclaje_num: 'El número de anclaje debe ser mayor o igual a 1',
  ck_punto_anclaje_latitud: 'La latitud del anclaje debe estar entre -90 y 90',
  ck_punto_anclaje_longitud: 'La longitud del anclaje debe estar entre -180 y 180',
  ck_punto_anclaje_orientacion: 'Orientación inválida: azimut [0, 360), inclinación [-90, 90], rotación (-180, 180]',
  ck_punto_anclaje_radio_escala: 'El radio de activación y la escala del recurso 3D deben ser mayores que 0',
  ck_punto_anclaje_azimut: 'El azimut debe estar en [0, 360)',
  ck_punto_anclaje_inclinacion: 'La inclinación debe estar en [-90, 90]',
  ck_punto_anclaje_rotacion: 'La rotación debe estar en (-180, 180]',
  ck_punto_anclaje_radio: 'El radio de activación debe ser mayor que 0',
  ck_punto_anclaje_escala: 'La escala del recurso 3D debe ser mayor que 0',
  ck_punto_anclaje_altitud_suelo: 'La altitud respecto al suelo no puede ser negativa',
  ck_experiencia_precio: 'El precio total no puede ser negativo',
  ck_experiencia_descuento: 'El porcentaje de descuento debe estar entre 0 y 100',
  ck_experiencia_vigencia: 'La fecha de vencimiento debe ser posterior a la fecha de activación',
  ck_experiencia_cupos: 'El cupo mínimo debe ser al menos 1 y no superar el cupo máximo',
  ck_credencial_estado: 'Estado de credencial inválido',
  ck_credencial_beneficiarios: 'La cantidad de beneficiarios debe ser al menos 1',
  ck_credencial_monto: 'El monto abonado no puede ser negativo',
  ck_credencial_objeto_reserva: 'La credencial debe reservar exactamente un hito, un servicio o una experiencia',
  ck_credencial_validador: 'La credencial debe tener exactamente un validador (comercio o guía)',
  ck_credencial_canje_estado: 'El estado "canjeado" requiere fecha y hora de canje',
  ck_credencial_fecha_canje: 'La credencial solo puede canjearse en la fecha programada',
};

export async function responderBloque2(funcion, estadoExito = 200) {
  try {
    return Response.json(await funcion(), { status: estadoExito });
  } catch (e) {
    if (e?.code === '23514' && MENSAJES_CK_BLOQUE2[e.constraint]) {
      return Response.json({ error: MENSAJES_CK_BLOQUE2[e.constraint] }, { status: 400 });
    }
    if (e?.code === '42501') {
      return Response.json({ error: 'No tiene permisos en la base de datos para esta operación' }, { status: 403 });
    }
    const { estado, mensaje } = describirError(e);
    return Response.json({ error: mensaje }, { status: estado });
  }
}