// Autor: Samuel Sangroni (C.I. 30.849.206)
// Módulo: realidad-aumentada. CRUD de puntos de anclaje RA (REQ-CRUD-05) y visor 3D (REQ-CON-05).
import { ejecutar, consultar, transaccion } from '@/lib/db';
import { listar } from '@/lib/listado';
import { texto, numero, lista, invalido, noEncontrado } from '@/lib/api';

function validarAnclaje(datos) {
  const nombre_estado = texto(datos.nombre_estado, 'Estado', { max: 100 });
  const nombre_municipio = texto(datos.nombre_municipio, 'Municipio', { max: 100 });
  const nombre_parroquia = texto(datos.nombre_parroquia, 'Parroquia', { max: 100 });
  const nombre_hito = texto(datos.nombre_hito, 'Hito', { max: 150 });
  const num_anclaje = numero(datos.num_anclaje, 'Número de anclaje', { entero: true, min: 1, opcional: true });
  const id_recurso_3d = texto(datos.id_recurso_3d, 'ID de recurso 3D', { max: 80 });
  const latitud = numero(datos.latitud, 'Latitud', { min: -90, max: 90 });
  const longitud = numero(datos.longitud, 'Longitud', { min: -180, max: 180 });
  const altitud_suelo = numero(datos.altitud_suelo, 'Altitud sobre el suelo (m)', { min: 0 });
  const azimut = numero(datos.azimut, 'Azimut (°)', { min: 0, max: 359.99 });
  const inclinacion = numero(datos.inclinacion, 'Inclinación (°)', { min: -90, max: 90 });
  const rotacion = numero(datos.rotacion, 'Rotación (°)', { min: -179.99, max: 180 });
  if (rotacion <= -180) throw invalido('La rotación debe ser mayor a -180° y menor o igual a 180°');
  const radio_activacion = numero(datos.radio_activacion, 'Radio de activación (m)');
  if (radio_activacion <= 0) throw invalido('El radio de activación debe ser mayor que 0');
  const escala = numero(datos.escala, 'Escala');
  if (escala <= 0) throw invalido('La escala debe ser mayor que 0');

  const hipervinculos = [
    ...new Set(
      lista(datos.hipervinculos ?? [], 'Hipervínculos')
        .map((u) => String(u ?? '').trim())
        .filter(Boolean),
    ),
  ];

  return {
    nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje,
    id_recurso_3d, latitud, longitud, altitud_suelo, azimut, inclinacion, rotacion,
    radio_activacion, escala, hipervinculos,
  };
}

export function listarAnclajes(params) {
  const filtros = [];
  const estado = params.get('estado');
  const hito = params.get('hito');
  if (estado) filtros.push({ sql: 'pa.nombre_estado = ?', valor: estado });
  if (hito) filtros.push({ sql: 'pa.nombre_hito = ?', valor: hito });

  return listar(ejecutar, {
    select: `
      pa.nombre_estado, pa.nombre_municipio, pa.nombre_parroquia, pa.nombre_hito,
      pa.num_anclaje, pa.id_recurso_3d, pa.latitud, pa.longitud, pa.altitud_suelo,
      pa.azimut, pa.inclinacion, pa.rotacion, pa.radio_activacion, pa.escala,
      COALESCE(
        ARRAY(
          SELECT ha.hipervinculo FROM hipervinculo_anclaje ha
          WHERE ha.nombre_estado = pa.nombre_estado
            AND ha.nombre_municipio = pa.nombre_municipio
            AND ha.nombre_parroquia = pa.nombre_parroquia
            AND ha.nombre_hito = pa.nombre_hito
            AND ha.num_anclaje = pa.num_anclaje
          ORDER BY ha.hipervinculo
        ), ARRAY[]::varchar[]
      ) AS hipervinculos
    `,
    from: 'punto_anclaje pa',
    columnasBuscar: ['pa.nombre_hito', 'pa.id_recurso_3d', 'pa.nombre_estado', 'pa.nombre_parroquia'],
    columnasOrden: {
      nombre_hito: 'pa.nombre_hito',
      num_anclaje: 'pa.num_anclaje',
      id_recurso_3d: 'pa.id_recurso_3d',
      radio_activacion: 'pa.radio_activacion',
      escala: 'pa.escala',
    },
    ordenDefecto: 'pa.nombre_hito',
    filtros,
  }, params);
}

export async function obtenerAnclaje(est, mun, par, nomHito, num) {
  const filas = await consultar(
    `SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            num_anclaje, id_recurso_3d, latitud, longitud, altitud_suelo,
            azimut, inclinacion, rotacion, radio_activacion, escala
     FROM punto_anclaje
     WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3
       AND nombre_hito = $4 AND num_anclaje = $5`,
    [est, mun, par, nomHito, num],
  );
  if (filas.length === 0) throw noEncontrado('Punto de anclaje no encontrado');
  const links = await consultar(
    `SELECT hipervinculo FROM hipervinculo_anclaje
     WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3
       AND nombre_hito = $4 AND num_anclaje = $5
     ORDER BY hipervinculo`,
    [est, mun, par, nomHito, num],
  );
  return { ...filas[0], hipervinculos: links.map((l) => l.hipervinculo) };
}

export async function crearAnclaje(datos) {
  const a = validarAnclaje(datos);
  const numFinal = await transaccion(async (c) => {
    let num = a.num_anclaje;
    if (!num) {
      const sig = await c.query(
        `SELECT COALESCE(MAX(num_anclaje), 0) + 1 AS sig
         FROM punto_anclaje
         WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3 AND nombre_hito = $4`,
        [a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito],
      );
      num = sig.rows[0].sig;
    }

    await c.query(
      `INSERT INTO punto_anclaje (
         nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje,
         id_recurso_3d, latitud, longitud, altitud_suelo, azimut, inclinacion, rotacion,
         radio_activacion, escala
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito, num,
        a.id_recurso_3d, a.latitud, a.longitud, a.altitud_suelo, a.azimut, a.inclinacion,
        a.rotacion, a.radio_activacion, a.escala,
      ],
    );

    for (const url of a.hipervinculos) {
      await c.query(
        `INSERT INTO hipervinculo_anclaje (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje, hipervinculo)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito, num, url],
      );
    }
    return num;
  });

  return obtenerAnclaje(a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito, numFinal);
}

export async function actualizarAnclaje(estActual, munActual, parActual, hitoActual, numActual, datos) {
  const a = validarAnclaje({
    ...datos,
    nombre_estado: datos.nombre_estado ?? estActual,
    nombre_municipio: datos.nombre_municipio ?? munActual,
    nombre_parroquia: datos.nombre_parroquia ?? parActual,
    nombre_hito: datos.nombre_hito ?? hitoActual,
    num_anclaje: datos.num_anclaje ?? numActual,
  });

  await transaccion(async (c) => {
    const r = await c.query(
      `UPDATE punto_anclaje
       SET id_recurso_3d = $1, latitud = $2, longitud = $3, altitud_suelo = $4,
           azimut = $5, inclinacion = $6, rotacion = $7, radio_activacion = $8, escala = $9
       WHERE nombre_estado = $10 AND nombre_municipio = $11 AND nombre_parroquia = $12
         AND nombre_hito = $13 AND num_anclaje = $14`,
      [
        a.id_recurso_3d, a.latitud, a.longitud, a.altitud_suelo,
        a.azimut, a.inclinacion, a.rotacion, a.radio_activacion, a.escala,
        estActual, munActual, parActual, hitoActual, numActual,
      ],
    );
    if (r.rowCount === 0) throw noEncontrado('Punto de anclaje no encontrado');

    await c.query(
      `DELETE FROM hipervinculo_anclaje
       WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3
         AND nombre_hito = $4 AND num_anclaje = $5`,
      [estActual, munActual, parActual, hitoActual, numActual],
    );

    for (const url of a.hipervinculos) {
      await c.query(
        `INSERT INTO hipervinculo_anclaje (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje, hipervinculo)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [estActual, munActual, parActual, hitoActual, numActual, url],
      );
    }
  });

  return obtenerAnclaje(estActual, munActual, parActual, hitoActual, numActual);
}

export async function eliminarAnclaje(est, mun, par, nomHito, num) {
  const r = await ejecutar(
    `DELETE FROM punto_anclaje
     WHERE nombre_estado = $1 AND nombre_municipio = $2 AND nombre_parroquia = $3
       AND nombre_hito = $4 AND num_anclaje = $5`,
    [est, mun, par, nomHito, num],
  );
  if (r.rowCount === 0) throw noEncontrado('Punto de anclaje no encontrado');
  return { mensaje: 'Punto de anclaje eliminado' };
}

export async function buscarAnclajesCercanos(lat, lon, elev) {
  const latitud = numero(lat, 'Latitud', { min: -90, max: 90 });
  const longitud = numero(lon, 'Longitud', { min: -180, max: 180 });
  const elevacion = numero(elev, 'Elevación (m s. n. m.)');
  return consultar('SELECT * FROM fn_anclajes_ra_cercanos($1, $2, $3)', [latitud, longitud, elevacion]);
}