// Autor: Samuel Sangroni (C.I. 30.849.206)
// Módulo: comercial. CRUD de Experiencias Promocionales (REQ-CRUD-12 / GC-01).
import { ejecutar, consultar, transaccion } from '@/lib/db';
import { listar } from '@/lib/listado';
import { texto, numero, lista, invalido, noEncontrado, ErrorApi } from '@/lib/api';
import { obtenerIdentidadActor } from '@/modulos/comercial/consultas';

function fechaSoloInput(v, nombre) {
  const t = texto(v, nombre, { max: 20 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) {
    throw invalido(`El campo "${nombre}" debe tener formato YYYY-MM-DD`);
  }
  return t;
}

// =============================================
// 1. OPCIONES PARA FORMULARIO (R50 y R51)
// =============================================

export async function obtenerOpcionesExperiencia(sesion) {
  const actor = await obtenerIdentidadActor(sesion);

  const [rutas, pasosHitos, adscritos, comercios] = await Promise.all([
    consultar(`
      SELECT nombre_estado, nombre_municipio, nombre_ruta, duracion_estimada, nivel_dificultad
      FROM ruta
      ORDER BY nombre_estado, nombre_ruta
    `),
    consultar(`
      SELECT DISTINCT nombre_estado, nombre_municipio, nombre_ruta,
             estado_hito, municipio_hito, parroquia_hito, nombre_hito
      FROM paso_ruta
      WHERE nombre_hito IS NOT NULL
      ORDER BY nombre_estado, nombre_ruta, nombre_hito
    `),
    consultar(`
      SELECT a.num_rtn, a.cod_licencia, a.nombre_estado, a.nombre_municipio, a.nombre_ruta,
             g.nombres, g.apellidos, g.zona
      FROM adscrito a
      JOIN guia g ON g.num_rtn = a.num_rtn AND g.cod_licencia = a.cod_licencia
      ORDER BY g.nombres, g.apellidos
    `),
    consultar(`
      SELECT rif, razon_social, categoria_com
      FROM comercio
      ORDER BY razon_social
    `),
  ]);

  return { actor, rutas, pasosHitos, adscritos, comercios };
}

// =============================================
// 2. LISTADO Y DETALLE
// =============================================

export async function listarExperiencias(sesion, params) {
  const actor = await obtenerIdentidadActor(sesion);
  const filtros = [];

  if (actor.rol === 'comercio') {
    filtros.push({ sql: 'e.rif_promotor = ?', valor: actor.rif });
  } else if (actor.rol === 'guia') {
    filtros.push({ sql: 'e.num_rtn_guia = ?', valor: actor.num_rtn });
    filtros.push({ sql: 'e.cod_licencia_guia = ?', valor: actor.cod_licencia });
  }

  const vigencia = params.get('vigencia');
  if (vigencia === 'vigente') {
    filtros.push({ sql: 'e.fecha_activacion <= CURRENT_DATE AND e.fecha_vencimiento >= CURRENT_DATE AND 1 = ?', valor: 1 });
  } else if (vigencia === 'proxima') {
    filtros.push({ sql: 'e.fecha_activacion > CURRENT_DATE AND 1 = ?', valor: 1 });
  } else if (vigencia === 'vencida') {
    filtros.push({ sql: 'e.fecha_vencimiento < CURRENT_DATE AND 1 = ?', valor: 1 });
  }

  return listar(ejecutar, {
    select: `
      e.titulo,
      TO_CHAR(e.fecha_activacion, 'YYYY-MM-DD') AS fecha_activacion,
      TO_CHAR(e.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento,
      e.descripcion,
      e.precio_total,
      e.porcentaje_descuento,
      ROUND(e.precio_total * (1 - e.porcentaje_descuento / 100.0), 2) AS precio_final,
      e.cupo_minimo,
      e.cupo_maximo,
      e.codigo_promocional,
      e.rif_promotor,
      co.razon_social AS nombre_promotor,
      e.num_rtn_guia,
      e.cod_licencia_guia,
      (g.nombres || ' ' || g.apellidos) AS nombre_guia,
      e.estado_ruta,
      e.municipio_ruta,
      e.nombre_ruta,
      CASE
        WHEN e.fecha_vencimiento < CURRENT_DATE THEN 'vencida'
        WHEN e.fecha_activacion > CURRENT_DATE THEN 'próxima'
        ELSE 'vigente'
      END AS estado_vigencia,
      (SELECT COUNT(*)::int FROM incluye_hito ih
       WHERE ih.titulo = e.titulo AND ih.fecha_activacion = e.fecha_activacion) AS num_hitos,
      (SELECT COUNT(*)::int FROM incluye_servicio isv
       WHERE isv.titulo = e.titulo AND isv.fecha_activacion = e.fecha_activacion) AS num_servicios
    `,
    from: `
      experiencia e
      JOIN comercio co ON co.rif = e.rif_promotor
      JOIN guia g ON g.num_rtn = e.num_rtn_guia AND g.cod_licencia = e.cod_licencia_guia
    `,
    columnasBuscar: ['e.titulo', 'e.codigo_promocional', 'e.nombre_ruta', 'co.razon_social'],
    columnasOrden: {
      titulo: 'e.titulo',
      fecha_activacion: 'e.fecha_activacion',
      fecha_vencimiento: 'e.fecha_vencimiento',
      precio_total: 'e.precio_total',
      cupo_maximo: 'e.cupo_maximo',
    },
    ordenDefecto: 'e.fecha_activacion',
    dirDefecto: 'desc',
    filtros,
  }, params);
}

export async function obtenerExperiencia(titulo, fechaActivacion) {
  const filas = await consultar(
    `SELECT e.titulo,
            TO_CHAR(e.fecha_activacion, 'YYYY-MM-DD') AS fecha_activacion,
            TO_CHAR(e.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento,
            e.descripcion, e.precio_total, e.porcentaje_descuento,
            ROUND(e.precio_total * (1 - e.porcentaje_descuento / 100.0), 2) AS precio_final,
            e.cupo_minimo, e.cupo_maximo, e.codigo_promocional,
            e.rif_promotor, co.razon_social AS nombre_promotor,
            e.num_rtn_guia, e.cod_licencia_guia,
            (g.nombres || ' ' || g.apellidos) AS nombre_guia,
            e.estado_ruta, e.municipio_ruta, e.nombre_ruta
     FROM experiencia e
     JOIN comercio co ON co.rif = e.rif_promotor
     JOIN guia g ON g.num_rtn = e.num_rtn_guia AND g.cod_licencia = e.cod_licencia_guia
     WHERE e.titulo = $1 AND e.fecha_activacion = $2::date`,
    [titulo, fechaActivacion],
  );
  if (filas.length === 0) throw noEncontrado('Experiencia promocional no encontrada');

  const [hitos, servicios] = await Promise.all([
    consultar(
      `SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito
       FROM incluye_hito
       WHERE titulo = $1 AND fecha_activacion = $2::date
       ORDER BY nombre_hito`,
      [titulo, fechaActivacion],
    ),
    consultar(
      `SELECT isv.rif_comercio, co.razon_social,
              COALESCE(
                ARRAY(
                  SELECT dis.detalle FROM detalle_incluye_servicio dis
                  WHERE dis.titulo = isv.titulo
                    AND dis.fecha_activacion = isv.fecha_activacion
                    AND dis.rif_comercio = isv.rif_comercio
                  ORDER BY dis.detalle
                ), ARRAY[]::varchar[]
              ) AS detalles
       FROM incluye_servicio isv
       JOIN comercio co ON co.rif = isv.rif_comercio
       WHERE isv.titulo = $1 AND isv.fecha_activacion = $2::date
       ORDER BY co.razon_social`,
      [titulo, fechaActivacion],
    ),
  ]);

  return { ...filas[0], hitos, servicios };
}

// =============================================
// 3. VALIDACIÓN Y ESCRITURA (CREAR, EDITAR, ELIMINAR)
// =============================================

function validarExperiencia(actor, datos) {
  const titulo = texto(datos.titulo, 'Título', { max: 120 });
  const fecha_activacion = fechaSoloInput(datos.fecha_activacion, 'Fecha de activación');
  const fecha_vencimiento = fechaSoloInput(datos.fecha_vencimiento, 'Fecha de vencimiento');
  if (fecha_activacion >= fecha_vencimiento) {
    throw invalido('La fecha de vencimiento debe ser posterior a la fecha de activación (R49)');
  }

  const descripcion = texto(datos.descripcion, 'Descripción', { max: 2000 });
  const precio_total = numero(datos.precio_total, 'Precio total', { min: 0 });
  const porcentaje_descuento = numero(datos.porcentaje_descuento ?? 0, 'Porcentaje de descuento', { min: 0, max: 100 });
  const cupo_minimo = numero(datos.cupo_minimo, 'Cupo mínimo', { entero: true, min: 1 });
  const cupo_maximo = numero(datos.cupo_maximo, 'Cupo máximo', { entero: true, min: 1 });
  if (cupo_minimo > cupo_maximo) {
    throw invalido('El cupo mínimo no puede ser mayor que el cupo máximo (R47)');
  }

  const codigoRaw = datos.codigo_promocional ? String(datos.codigo_promocional).trim() : '';
  const codigo_promocional = codigoRaw ? texto(codigoRaw, 'Código promocional', { max: 40 }) : null;

  const estado_ruta = texto(datos.estado_ruta, 'Estado de la ruta', { max: 100 });
  const municipio_ruta = texto(datos.municipio_ruta, 'Municipio de la ruta', { max: 100 });
  const nombre_ruta = texto(datos.nombre_ruta, 'Ruta', { max: 120 });

  const rif_promotor = actor.rol === 'comercio'
    ? actor.rif
    : texto(datos.rif_promotor, 'Comercio promotor', { max: 15 });

  const num_rtn_guia = actor.rol === 'guia'
    ? actor.num_rtn
    : texto(datos.num_rtn_guia, 'Guía (RTN)', { max: 20 });

  const cod_licencia_guia = actor.rol === 'guia'
    ? actor.cod_licencia
    : texto(datos.cod_licencia_guia, 'Guía (Licencia)', { max: 20 });

  const hitosUnicos = new Map();
  for (const h of lista(datos.hitos ?? [], 'Hitos incluidos')) {
    const item = {
      nombre_estado: texto(h.nombre_estado, 'Estado del hito'),
      nombre_municipio: texto(h.nombre_municipio, 'Municipio del hito'),
      nombre_parroquia: texto(h.nombre_parroquia, 'Parroquia del hito'),
      nombre_hito: texto(h.nombre_hito, 'Nombre del hito'),
    };
    hitosUnicos.set(
      `${item.nombre_estado}|${item.nombre_municipio}|${item.nombre_parroquia}|${item.nombre_hito}`,
      item,
    );
  }
  const hitos = [...hitosUnicos.values()];

  const serviciosUnicos = new Map();
  for (const s of lista(datos.servicios ?? [], 'Servicios comerciales incluidos')) {
    const rif = texto(s.rif_comercio, 'Comercio del servicio', { max: 15 });
    const detalles = [
      ...new Set(
        lista(s.detalles ?? [], 'Detalles del servicio', { minimo: 1 })
          .map((d) => String(d ?? '').trim())
          .filter(Boolean),
      ),
    ];
    if (detalles.length === 0) {
      throw invalido(`Debe indicar al menos un detalle para el servicio del comercio ${rif}`);
    }
    const prev = serviciosUnicos.get(rif);
    serviciosUnicos.set(rif, {
      rif_comercio: rif,
      detalles: prev ? [...new Set([...prev.detalles, ...detalles])] : detalles,
    });
  }
  const servicios = [...serviciosUnicos.values()];

  if (hitos.length === 0 && servicios.length === 0) {
    throw invalido('La experiencia debe incluir al menos un hito de la ruta o un servicio comercial');
  }

  return {
    titulo, fecha_activacion, fecha_vencimiento, descripcion,
    precio_total, porcentaje_descuento, cupo_minimo, cupo_maximo, codigo_promocional,
    rif_promotor, num_rtn_guia, cod_licencia_guia,
    estado_ruta, municipio_ruta, nombre_ruta,
    hitos, servicios,
  };
}

async function verificarPropietario(actor, titulo, fechaActivacion) {
  const filas = await consultar(
    'SELECT rif_promotor, num_rtn_guia, cod_licencia_guia FROM experiencia WHERE titulo = $1 AND fecha_activacion = $2::date',
    [titulo, fechaActivacion],
  );
  if (filas.length === 0) throw noEncontrado('Experiencia promocional no encontrada');
  const exp = filas[0];

  if (actor.rol === 'comercio' && exp.rif_promotor !== actor.rif) {
    throw new ErrorApi('Solo puede gestionar experiencias promovidas por su comercio', 403);
  }
  if (actor.rol === 'guia' && (exp.num_rtn_guia !== actor.num_rtn || exp.cod_licencia_guia !== actor.cod_licencia)) {
    throw new ErrorApi('Solo puede gestionar experiencias dirigidas por usted', 403);
  }
}

export async function crearExperiencia(sesion, datos) {
  const actor = await obtenerIdentidadActor(sesion);
  const e = validarExperiencia(actor, datos);

  await transaccion(async (c) => {
    await c.query(
      `INSERT INTO experiencia (
         titulo, fecha_activacion, descripcion, precio_total, porcentaje_descuento,
         cupo_minimo, cupo_maximo, fecha_vencimiento, codigo_promocional,
         rif_promotor, num_rtn_guia, cod_licencia_guia,
         estado_ruta, municipio_ruta, nombre_ruta
       ) VALUES ($1,$2::date,$3,$4,$5,$6,$7,$8::date,$9,$10,$11,$12,$13,$14,$15)`,
      [
        e.titulo, e.fecha_activacion, e.descripcion, e.precio_total, e.porcentaje_descuento,
        e.cupo_minimo, e.cupo_maximo, e.fecha_vencimiento, e.codigo_promocional,
        e.rif_promotor, e.num_rtn_guia, e.cod_licencia_guia,
        e.estado_ruta, e.municipio_ruta, e.nombre_ruta,
      ],
    );

    for (const h of e.hitos) {
      await c.query(
        `INSERT INTO incluye_hito (titulo, fecha_activacion, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
         VALUES ($1,$2::date,$3,$4,$5,$6)`,
        [e.titulo, e.fecha_activacion, h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito],
      );
    }

    for (const s of e.servicios) {
      await c.query(
        `INSERT INTO incluye_servicio (titulo, fecha_activacion, rif_comercio)
         VALUES ($1,$2::date,$3)`,
        [e.titulo, e.fecha_activacion, s.rif_comercio],
      );
      for (const det of s.detalles) {
        await c.query(
          `INSERT INTO detalle_incluye_servicio (titulo, fecha_activacion, rif_comercio, detalle)
           VALUES ($1,$2::date,$3,$4)`,
          [e.titulo, e.fecha_activacion, s.rif_comercio, det],
        );
      }
    }
  });

  return obtenerExperiencia(e.titulo, e.fecha_activacion);
}

export async function actualizarExperiencia(sesion, tituloActual, fechaActActual, datos) {
  const actor = await obtenerIdentidadActor(sesion);
  await verificarPropietario(actor, tituloActual, fechaActActual);
  const e = validarExperiencia(actor, datos);

  await transaccion(async (c) => {
    await c.query('DELETE FROM incluye_hito WHERE titulo = $1 AND fecha_activacion = $2::date', [
      tituloActual, fechaActActual,
    ]);
    await c.query('DELETE FROM incluye_servicio WHERE titulo = $1 AND fecha_activacion = $2::date', [
      tituloActual, fechaActActual,
    ]);

    const r = await c.query(
      `UPDATE experiencia
       SET titulo = $1, fecha_activacion = $2::date, descripcion = $3,
           precio_total = $4, porcentaje_descuento = $5,
           cupo_minimo = $6, cupo_maximo = $7,
           fecha_vencimiento = $8::date, codigo_promocional = $9,
           rif_promotor = $10, num_rtn_guia = $11, cod_licencia_guia = $12,
           estado_ruta = $13, municipio_ruta = $14, nombre_ruta = $15
       WHERE titulo = $16 AND fecha_activacion = $17::date`,
      [
        e.titulo, e.fecha_activacion, e.descripcion,
        e.precio_total, e.porcentaje_descuento,
        e.cupo_minimo, e.cupo_maximo,
        e.fecha_vencimiento, e.codigo_promocional,
        e.rif_promotor, e.num_rtn_guia, e.cod_licencia_guia,
        e.estado_ruta, e.municipio_ruta, e.nombre_ruta,
        tituloActual, fechaActActual,
      ],
    );
    if (r.rowCount === 0) throw noEncontrado('Experiencia promocional no encontrada');

    for (const h of e.hitos) {
      await c.query(
        `INSERT INTO incluye_hito (titulo, fecha_activacion, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
         VALUES ($1,$2::date,$3,$4,$5,$6)`,
        [e.titulo, e.fecha_activacion, h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito],
      );
    }

    for (const s of e.servicios) {
      await c.query(
        `INSERT INTO incluye_servicio (titulo, fecha_activacion, rif_comercio)
         VALUES ($1,$2::date,$3)`,
        [e.titulo, e.fecha_activacion, s.rif_comercio],
      );
      for (const det of s.detalles) {
        await c.query(
          `INSERT INTO detalle_incluye_servicio (titulo, fecha_activacion, rif_comercio, detalle)
           VALUES ($1,$2::date,$3,$4)`,
          [e.titulo, e.fecha_activacion, s.rif_comercio, det],
        );
      }
    }
  });

  return obtenerExperiencia(e.titulo, e.fecha_activacion);
}

export async function eliminarExperiencia(sesion, titulo, fechaActivacion) {
  const actor = await obtenerIdentidadActor(sesion);
  await verificarPropietario(actor, titulo, fechaActivacion);

  const r = await ejecutar(
    'DELETE FROM experiencia WHERE titulo = $1 AND fecha_activacion = $2::date',
    [titulo, fechaActivacion],
  );
  if (r.rowCount === 0) throw noEncontrado('Experiencia promocional no encontrada');
  return { mensaje: 'Experiencia promocional eliminada' };
}