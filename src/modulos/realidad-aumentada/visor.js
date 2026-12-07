// Autor: Samuel Sangroni (C.I. 30.849.206)
// Módulo: realidad-aumentada. Visor por proximidad 3D (REQ-CON-05 / V-10).
import { consultar } from '@/lib/db';
import { numero } from '@/lib/api';

/** Devuelve los hitos que poseen anclajes RA activos para simular ubicación en un clic. */
export async function obtenerReferenciasVisor() {
  const hitos = await consultar(`
    SELECT h.nombre_estado,
           h.nombre_municipio,
           h.nombre_parroquia,
           h.nombre_hito,
           h.latitud,
           h.longitud,
           h.elevacion,
           COUNT(pa.num_anclaje)::int AS total_anclajes,
           MAX(pa.radio_activacion) AS max_radio
    FROM hito h
    JOIN punto_anclaje pa
      ON pa.nombre_estado = h.nombre_estado
     AND pa.nombre_municipio = h.nombre_municipio
     AND pa.nombre_parroquia = h.nombre_parroquia
     AND pa.nombre_hito = h.nombre_hito
    WHERE h.estado_operativo <> 'cerrado permanentemente'
    GROUP BY h.nombre_estado, h.nombre_municipio, h.nombre_parroquia,
             h.nombre_hito, h.latitud, h.longitud, h.elevacion
    ORDER BY h.nombre_estado, h.nombre_hito
  `);

  return {
    referencias: hitos.map((h) => ({
      ...h,
      latitud: Number(h.latitud),
      longitud: Number(h.longitud),
      elevacion: Number(h.elevacion),
      max_radio: Number(h.max_radio),
    })),
  };
}

/** Ejecuta fn_anclajes_ra_cercanos(lat, lon, elev) en PostgreSQL. */
export async function buscarAnclajesCercanos(params) {
  const latitud = numero(params.get('lat'), 'Latitud', { min: -90, max: 90 });
  const longitud = numero(params.get('lon'), 'Longitud', { min: -180, max: 180 });
  const elevacion = numero(params.get('elev'), 'Elevación (m s. n. m.)');

  const filas = await consultar(
    `SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            num_anclaje, id_recurso_3d, latitud, longitud, altitud_snm,
            azimut, inclinacion, rotacion, radio_activacion, escala,
            distancia_3d_metros, hipervinculos
     FROM fn_anclajes_ra_cercanos($1::numeric, $2::numeric, $3::numeric)`,
    [latitud, longitud, elevacion],
  );

  return {
    posicion: { latitud, longitud, elevacion },
    total: filas.length,
    anclajes: filas.map((f) => ({
      ...f,
      num_anclaje: Number(f.num_anclaje),
      latitud: Number(f.latitud),
      longitud: Number(f.longitud),
      altitud_snm: Number(f.altitud_snm),
      azimut: Number(f.azimut),
      inclinacion: Number(f.inclinacion),
      rotacion: Number(f.rotacion),
      radio_activacion: Number(f.radio_activacion),
      escala: Number(f.escala),
      distancia_3d_metros: Number(f.distancia_3d_metros),
      hipervinculos: Array.isArray(f.hipervinculos) ? f.hipervinculos : [],
    })),
  };
}