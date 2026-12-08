// Autor: Samuel Sangroni (C.I. 30.849.206)
// Módulo: comercial. Consultas y transacciones de Credenciales (REQ-CRUD-15 y REQ-CON-07).
import { randomBytes } from 'node:crypto';
import { ejecutar, consultar, transaccion } from '@/lib/db';
import { listar } from '@/lib/listado';
import { texto, numero, lista, invalido, noEncontrado, ErrorApi } from '@/lib/api';

function fechaHoraInput(v, nombre) {
  const t = texto(v, nombre, { max: 30 });
  const limpio = t.replace('T', ' ');
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(limpio)) {
    throw invalido(`El campo "${nombre}" debe tener formato de fecha y hora válido`);
  }
  return limpio;
}

function generarCodigoVerificacion() {
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas' }).format(new Date()).replace(/-/g, '');
  const sufijo = randomBytes(3).toString('hex').toUpperCase();
  return `RV-${hoy}-${sufijo}`;
}

/** Resuelve la clave primaria real del actor conectado a partir de sesion.id (id_usuario). */
export async function obtenerIdentidadActor(sesion) {
  if (!sesion) throw new ErrorApi('Debe iniciar sesión', 401);

  if (sesion.rol === 'visitante') {
    const filas = await consultar(
      'SELECT tipo_documento, num_documento, nombres, apellidos FROM visitante WHERE id_usuario = $1',
      [sesion.id],
    );
    if (filas.length === 0) throw noEncontrado('Perfil de visitante no encontrado');
    return { rol: 'visitante', ...filas[0] };
  }

  if (sesion.rol === 'comercio') {
    const filas = await consultar(
      'SELECT rif, razon_social, categoria_com FROM comercio WHERE id_usuario = $1',
      [sesion.id],
    );
    if (filas.length === 0) throw noEncontrado('Perfil de comercio no encontrado');
    return { rol: 'comercio', ...filas[0] };
  }

  if (sesion.rol === 'guia') {
    const filas = await consultar(
      'SELECT num_rtn, cod_licencia, nombres, apellidos FROM guia WHERE id_usuario = $1',
      [sesion.id],
    );
    if (filas.length === 0) throw noEncontrado('Perfil de guía no encontrado');
    return { rol: 'guia', ...filas[0] };
  }

  return { rol: sesion.rol, id: sesion.id, nombre: sesion.nombre };
}

// =============================================
// 1. OPCIONES Y CUPOS PARA COMPRA (V-07)
// =============================================

export async function obtenerOpcionesCompra(sesion, params) {
  const tituloCupo = params?.get('titulo');
  const fechaActCupo = params?.get('fecha_activacion');
  const fechaHoraCupo = params?.get('fecha_hora');

  if (tituloCupo && fechaActCupo && fechaHoraCupo) {
    const fh = fechaHoraInput(fechaHoraCupo, 'Fecha y hora programada');
    const filas = await consultar(
      'SELECT fn_cupos_disponibles($1::varchar, $2::date, $3::timestamp) AS cupos_disponibles',
      [tituloCupo, fechaActCupo, fh],
    );
    return { cupos_disponibles: Number(filas[0]?.cupos_disponibles ?? 0) };
  }

  const consultas = [
    consultar(`
      SELECT e.titulo,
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
             e.nombre_ruta
      FROM experiencia e
      JOIN comercio co ON co.rif = e.rif_promotor
      JOIN guia g ON g.num_rtn = e.num_rtn_guia AND g.cod_licencia = e.cod_licencia_guia
      WHERE e.fecha_vencimiento >= CURRENT_DATE
      ORDER BY e.fecha_activacion, e.titulo
    `),
    consultar(`
      SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
             estado_operativo, libre_acceso
      FROM hito
      WHERE estado_operativo = 'disponible'
      ORDER BY nombre_estado, nombre_hito
    `),
    consultar(`
      SELECT rif, razon_social, categoria_com, aforo
      FROM comercio
      ORDER BY razon_social
    `),
    consultar(`
      SELECT num_rtn, cod_licencia, nombres, apellidos, tarifa_horaria, zona
      FROM guia
      ORDER BY nombres, apellidos
    `),
  ];

  // Si entra el administrador, le cargamos los visitantes para que pueda probar emisión
  if (sesion.rol === 'administrador') {
    consultas.push(
      consultar('SELECT tipo_documento, num_documento, nombres, apellidos FROM visitante ORDER BY nombres, apellidos'),
    );
  }

  const resultados = await Promise.all(consultas);
  return {
    rol: sesion.rol,
    experiencias: resultados[0],
    hitos: resultados[1],
    comercios: resultados[2],
    guias: resultados[3],
    visitantes: sesion.rol === 'administrador' ? resultados[4] : [],
  };
}

// =============================================
// 2. LISTAR, OBTENER, EMITIR Y CANCELAR CREDENCIALES (V-07, V-08)
// =============================================

export async function listarCredenciales(sesion, params) {
  const actor = await obtenerIdentidadActor(sesion);
  const filtros = [];

  if (actor.rol === 'visitante') {
    filtros.push({ sql: 'c.tipo_doc_adq = ?', valor: actor.tipo_documento });
    filtros.push({ sql: 'c.num_doc_adq = ?', valor: actor.num_documento });
  } else if (actor.rol === 'comercio') {
    filtros.push({ sql: 'c.rif_validador = ?', valor: actor.rif });
  } else if (actor.rol === 'guia') {
    filtros.push({ sql: 'c.rtn_validador = ?', valor: actor.num_rtn });
    filtros.push({ sql: 'c.licencia_validador = ?', valor: actor.cod_licencia });
  }

  const estado = params.get('estado');
  if (estado) filtros.push({ sql: 'c.estado = ?', valor: estado });

  const tipo = params.get('tipo');
  if (tipo === 'hito') filtros.push({ sql: 'c.nombre_hito IS NOT NULL', valor: null });
  if (tipo === 'servicio') filtros.push({ sql: 'c.rif_servicio IS NOT NULL', valor: null });
  if (tipo === 'experiencia') filtros.push({ sql: 'c.titulo_exp IS NOT NULL', valor: null });

  // Nota: NO se hace JOIN a visitante porque rol_guia y rol_comercio no tienen SELECT sobre visitante
  return listar(ejecutar, {
    select: `
      c.cod_verificacion,
      TO_CHAR(c.fecha_hora_programada, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_programada,
      TO_CHAR(c.fecha_hora_canje, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_canje,
      c.cantidad_beneficiarios,
      c.monto_abonado,
      c.estado,
      c.tipo_doc_adq,
      c.num_doc_adq,
      CASE
        WHEN c.nombre_hito IS NOT NULL THEN 'hito'
        WHEN c.rif_servicio IS NOT NULL THEN 'servicio'
        ELSE 'experiencia'
      END AS tipo_reserva,
      CASE
        WHEN c.nombre_hito IS NOT NULL THEN c.nombre_hito || ' (' || c.parroquia_hito || ')'
        WHEN c.rif_servicio IS NOT NULL THEN COALESCE(cs.razon_social, c.rif_servicio)
        ELSE c.titulo_exp
      END AS descripcion_reserva,
      CASE
        WHEN c.rif_validador IS NOT NULL THEN COALESCE(cv.razon_social, c.rif_validador) || ' (Comercio)'
        ELSE COALESCE(gv.nombres || ' ' || gv.apellidos, c.rtn_validador) || ' (Guía)'
      END AS nombre_validador,
      COALESCE(
        ARRAY(
          SELECT drs.detalle FROM detalle_reserva_servicio drs
          WHERE drs.cod_verificacion = c.cod_verificacion
          ORDER BY drs.detalle
        ), ARRAY[]::varchar[]
      ) AS detalles_servicio
    `,
    from: `
      credencial c
      LEFT JOIN comercio cs ON cs.rif = c.rif_servicio
      LEFT JOIN comercio cv ON cv.rif = c.rif_validador
      LEFT JOIN guia gv ON gv.num_rtn = c.rtn_validador AND gv.cod_licencia = c.licencia_validador
    `,
    columnasBuscar: ['c.cod_verificacion', 'c.nombre_hito', 'c.titulo_exp', 'cs.razon_social', 'c.num_doc_adq'],
    columnasOrden: {
      cod_verificacion: 'c.cod_verificacion',
      fecha_hora_programada: 'c.fecha_hora_programada',
      monto_abonado: 'c.monto_abonado',
      estado: 'c.estado',
      cantidad_beneficiarios: 'c.cantidad_beneficiarios',
    },
    ordenDefecto: 'c.fecha_hora_programada',
    dirDefecto: 'desc',
    filtros: filtros.filter((f) => f.valor !== null),
    whereExtra: filtros.filter((f) => f.valor === null).map((f) => f.sql),
  }, params);
}

export async function obtenerCredencial(sesion, codigo) {
  const actor = await obtenerIdentidadActor(sesion);
  const filas = await consultar(
    `SELECT c.cod_verificacion,
            TO_CHAR(c.fecha_hora_programada, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_programada,
            TO_CHAR(c.fecha_hora_canje, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_canje,
            c.cantidad_beneficiarios, c.monto_abonado, c.estado,
            c.tipo_doc_adq, c.num_doc_adq,
            c.estado_hito, c.municipio_hito, c.parroquia_hito, c.nombre_hito,
            c.rif_servicio, cs.razon_social AS nombre_comercio_servicio,
            c.titulo_exp, TO_CHAR(c.fecha_act_exp, 'YYYY-MM-DD') AS fecha_act_exp,
            c.rif_validador, cv.razon_social AS nombre_comercio_validador,
            c.rtn_validador, c.licencia_validador,
            (gv.nombres || ' ' || gv.apellidos) AS nombre_guia_validador
     FROM credencial c
     LEFT JOIN comercio cs ON cs.rif = c.rif_servicio
     LEFT JOIN comercio cv ON cv.rif = c.rif_validador
     LEFT JOIN guia gv ON gv.num_rtn = c.rtn_validador AND gv.cod_licencia = c.licencia_validador
     WHERE c.cod_verificacion = $1`,
    [codigo],
  );
  if (filas.length === 0) throw noEncontrado('Credencial no encontrada');
  const cred = filas[0];

  if (
    actor.rol === 'visitante' &&
    (cred.tipo_doc_adq !== actor.tipo_documento || cred.num_doc_adq !== actor.num_documento)
  ) {
    throw new ErrorApi('No tiene permiso para ver esta credencial', 403);
  }

  const detalles = await consultar(
    'SELECT detalle FROM detalle_reserva_servicio WHERE cod_verificacion = $1 ORDER BY detalle',
    [codigo],
  );
  return { ...cred, detalles_servicio: detalles.map((d) => d.detalle) };
}

export async function emitirCredencial(sesion, datos) {
  let tipo_doc_adq;
  let num_doc_adq;

  if (sesion.rol === 'visitante') {
    const actor = await obtenerIdentidadActor(sesion);
    tipo_doc_adq = actor.tipo_documento;
    num_doc_adq = actor.num_documento;
  } else if (sesion.rol === 'administrador') {
    tipo_doc_adq = texto(datos.tipo_doc_adq, 'Tipo de documento del visitante');
    num_doc_adq = texto(datos.num_doc_adq, 'Número de documento del visitante');
  } else {
    throw new ErrorApi('Solo un visitante o el administrador puede emitir credenciales', 403);
  }

  const tipo = texto(datos.tipo_reserva, 'Tipo de reserva');
  const fecha_hora_programada = fechaHoraInput(datos.fecha_hora_programada, 'Fecha y hora programada');
  const cantidad_beneficiarios = numero(datos.cantidad_beneficiarios, 'Cantidad de beneficiarios', {
    entero: true,
    min: 1,
  });

  let estado_hito = null;
  let municipio_hito = null;
  let parroquia_hito = null;
  let nombre_hito = null;
  let rif_servicio = null;
  let titulo_exp = null;
  let fecha_act_exp = null;
  let rif_validador = null;
  let rtn_validador = null;
  let licencia_validador = null;
  let monto_abonado = 0;
  let detallesServicio = [];

  if (tipo === 'experiencia') {
    titulo_exp = texto(datos.titulo_exp, 'Experiencia');
    fecha_act_exp = texto(datos.fecha_act_exp, 'Fecha de activación de la experiencia');

    const expRows = await consultar(
      `SELECT precio_total, porcentaje_descuento, rif_promotor, num_rtn_guia, cod_licencia_guia
       FROM experiencia
       WHERE titulo = $1 AND fecha_activacion = $2::date`,
      [titulo_exp, fecha_act_exp],
    );
    if (expRows.length === 0) throw noEncontrado('La experiencia seleccionada no existe');
    const exp = expRows[0];

    const precioUnitario = Number(exp.precio_total) * (1 - Number(exp.porcentaje_descuento) / 100);
    monto_abonado = Number((precioUnitario * cantidad_beneficiarios).toFixed(2));

    const tipoVal = datos.tipo_validador === 'comercio' ? 'comercio' : 'guia';
    if (tipoVal === 'comercio') {
      rif_validador = exp.rif_promotor;
    } else {
      rtn_validador = exp.num_rtn_guia;
      licencia_validador = exp.cod_licencia_guia;
    }
  } else if (tipo === 'hito') {
    estado_hito = texto(datos.estado_hito, 'Estado del hito');
    municipio_hito = texto(datos.municipio_hito, 'Municipio del hito');
    parroquia_hito = texto(datos.parroquia_hito, 'Parroquia del hito');
    nombre_hito = texto(datos.nombre_hito, 'Hito');
    monto_abonado = numero(datos.monto_abonado ?? 0, 'Monto abonado', { min: 0 });

    const tipoVal = texto(datos.tipo_validador, 'Tipo de validador');
    if (tipoVal === 'comercio') {
      rif_validador = texto(datos.rif_validador, 'Comercio validador');
    } else if (tipoVal === 'guia') {
      rtn_validador = texto(datos.rtn_validador, 'RTN del guía validador');
      licencia_validador = texto(datos.licencia_validador, 'Licencia del guía validador');
    } else {
      throw invalido('Debe seleccionar un comercio o guía validador');
    }
  } else if (tipo === 'servicio') {
    rif_servicio = texto(datos.rif_servicio, 'Comercio del servicio');
    rif_validador = rif_servicio;
    monto_abonado = numero(datos.monto_abonado ?? 0, 'Monto abonado', { min: 0 });
    detallesServicio = [
      ...new Set(
        lista(datos.detalles_servicio, 'Detalles del servicio reservado', { minimo: 1 })
          .map((d) => String(d ?? '').trim())
          .filter(Boolean),
      ),
    ];
    if (detallesServicio.length === 0) {
      throw invalido('Debe indicar al menos un detalle del servicio reservado');
    }
  } else {
    throw invalido('Tipo de reserva inválido (debe ser experiencia, hito o servicio)');
  }

  const cod_verificacion = generarCodigoVerificacion();

  await transaccion(async (c) => {
    await c.query(
      `INSERT INTO credencial (
         cod_verificacion, fecha_hora_programada, fecha_hora_canje,
         cantidad_beneficiarios, monto_abonado, estado,
         tipo_doc_adq, num_doc_adq,
         estado_hito, municipio_hito, parroquia_hito, nombre_hito,
         rif_servicio, titulo_exp, fecha_act_exp,
         rif_validador, rtn_validador, licencia_validador
       ) VALUES ($1,$2::timestamp,NULL,$3,$4,'emitido',$5,$6,$7,$8,$9,$10,$11,$12,$13::date,$14,$15,$16)`,
      [
        cod_verificacion,
        fecha_hora_programada,
        cantidad_beneficiarios,
        monto_abonado,
        tipo_doc_adq,
        num_doc_adq,
        estado_hito,
        municipio_hito,
        parroquia_hito,
        nombre_hito,
        rif_servicio,
        titulo_exp,
        fecha_act_exp,
        rif_validador,
        rtn_validador,
        licencia_validador,
      ],
    );

    for (const det of detallesServicio) {
      await c.query(
        'INSERT INTO detalle_reserva_servicio (cod_verificacion, detalle) VALUES ($1, $2)',
        [cod_verificacion, det],
      );
    }
  });

  return obtenerCredencial(sesion, cod_verificacion);
}

export async function cancelarCredencial(sesion, codigo) {
  const actor = await obtenerIdentidadActor(sesion);
  if (actor.rol !== 'visitante' && actor.rol !== 'administrador') {
    throw new ErrorApi('Solo el visitante titular o el administrador puede cancelar una credencial', 403);
  }

  let sql = `UPDATE credencial SET estado = 'cancelado' WHERE cod_verificacion = $1 AND estado = 'emitido'`;
  const valores = [codigo];
  if (actor.rol === 'visitante') {
    sql += ' AND tipo_doc_adq = $2 AND num_doc_adq = $3';
    valores.push(actor.tipo_documento, actor.num_documento);
  }

  const r = await ejecutar(sql, valores);
  if (r.rowCount === 0) {
    throw invalido('No se pudo cancelar: la credencial no existe, no le pertenece o ya no está en estado emitido');
  }
  return { mensaje: 'Credencial cancelada' };
}

// =============================================
// 3. VERIFICACIÓN Y CANJE DE CREDENCIALES (REQ-CON-07 / GC-02)
// =============================================

async function parametrosValidador(sesion, codigoParaAdmin = null) {
  if (sesion.rol === 'comercio') {
    const actor = await obtenerIdentidadActor(sesion);
    return { rif: actor.rif, rtn: null, licencia: null, etiqueta: `${actor.razon_social} (${actor.rif})` };
  }
  if (sesion.rol === 'guia') {
    const actor = await obtenerIdentidadActor(sesion);
    return {
      rif: null,
      rtn: actor.num_rtn,
      licencia: actor.cod_licencia,
      etiqueta: `${actor.nombres} ${actor.apellidos} (${actor.num_rtn})`,
    };
  }
  if (sesion.rol === 'administrador' && codigoParaAdmin) {
    const filas = await consultar(
      'SELECT rif_validador, rtn_validador, licencia_validador FROM credencial WHERE cod_verificacion = $1',
      [codigoParaAdmin],
    );
    const f = filas[0];
    return {
      rif: f?.rif_validador ?? null,
      rtn: f?.rtn_validador ?? null,
      licencia: f?.licencia_validador ?? null,
      etiqueta: 'Administrador',
    };
  }
  throw new ErrorApi('Solo un comercio, un guía o el administrador puede validar credenciales', 403);
}

export async function verificarCredencialParaValidador(sesion, codigo) {
  const cod = texto(codigo, 'Código de verificación', { max: 40 });
  const val = await parametrosValidador(sesion, cod);

  const filas = await consultar(
    `SELECT existe, es_canjeable, estado_actual, motivo, tipo_reserva, descripcion_reserva,
            TO_CHAR(fecha_hora_programada, 'YYYY-MM-DD"T"HH24:MI') AS fecha_hora_programada,
            cantidad_beneficiarios, monto_abonado
     FROM fn_verificar_credencial($1::varchar, $2::varchar, $3::varchar, $4::varchar)`,
    [cod, val.rif, val.rtn, val.licencia],
  );
  const res = filas[0];
  let detalles_servicio = [];
  if (res?.existe && res.tipo_reserva === 'servicio') {
    const dets = await consultar(
      'SELECT detalle FROM detalle_reserva_servicio WHERE cod_verificacion = $1 ORDER BY detalle',
      [cod],
    );
    detalles_servicio = dets.map((d) => d.detalle);
  }

  return {
    cod_verificacion: cod,
    validador: val.etiqueta,
    ...res,
    detalles_servicio,
  };
}

export async function canjearCredencial(sesion, codigo) {
  const cod = texto(codigo, 'Código de verificación', { max: 40 });
  const val = await parametrosValidador(sesion, cod);

  await ejecutar('CALL sp_validar_credencial($1::varchar, $2::varchar, $3::varchar, $4::varchar)', [
    cod,
    val.rif,
    val.rtn,
    val.licencia,
  ]);

  return {
    mensaje: `Credencial ${cod} canjeada exitosamente`,
    verificacion: await verificarCredencialParaValidador(sesion, cod),
  };
}