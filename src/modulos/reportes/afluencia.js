// Autor: Samuel Sangroni (C.I. 30.849.206)
// Módulo: reportes. Reporte de afluencia, calidad y seguridad percibida (REQ-REP-02 / I-11).
import { consultar } from '@/lib/db';
import { invalido } from '@/lib/api';

function fechaOpcional(valor, nombre) {
  if (!valor || !String(valor).trim()) return null;
  const limpio = String(valor).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
    throw invalido(`El campo "${nombre}" debe tener formato YYYY-MM-DD`);
  }
  return limpio;
}

export async function obtenerOpcionesReporteAfluencia() {
  const [estados, municipios] = await Promise.all([
    consultar('SELECT nombre_estado FROM estado ORDER BY nombre_estado'),
    consultar('SELECT nombre_estado, nombre_municipio FROM municipio ORDER BY nombre_estado, nombre_municipio'),
  ]);

  return {
    estados: estados.map((e) => e.nombre_estado),
    municipios,
  };
}

export async function obtenerReporteAfluencia(params) {
  const estado = params.get('estado')?.trim() || null;
  const municipio = params.get('municipio')?.trim() || null;
  const fechaInicio = fechaOpcional(params.get('fecha_inicio'), 'Fecha de inicio');
  const fechaFin = fechaOpcional(params.get('fecha_fin'), 'Fecha de fin');
  const tipoFiltro = params.get('tipo')?.trim() || '';

  if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
    throw invalido('La fecha de inicio no puede ser posterior a la fecha de fin');
  }

  const filasRaw = await consultar(
    `SELECT tipo_elemento, nombre_estado, nombre_municipio, nombre_elemento,
            total_actividad, credenciales_emitidas, calificacion_promedio,
            seguridad_promedio, pct_accesibilidad_fisica, distribucion_paises
     FROM fn_reporte_afluencia_seguridad($1::varchar, $2::varchar, $3::date, $4::date)
     ORDER BY total_actividad DESC, credenciales_emitidas DESC, nombre_elemento ASC`,
    [estado, municipio, fechaInicio, fechaFin],
  );

  const normalizadas = filasRaw.map((f) => {
    let paises = {};
    if (f.distribucion_paises) {
      paises = typeof f.distribucion_paises === 'string'
        ? JSON.parse(f.distribucion_paises)
        : f.distribucion_paises;
    }
    return {
      tipo_elemento: f.tipo_elemento,
      nombre_estado: f.nombre_estado,
      nombre_municipio: f.nombre_municipio,
      nombre_elemento: f.nombre_elemento,
      total_actividad: Number(f.total_actividad ?? 0),
      credenciales_emitidas: Number(f.credenciales_emitidas ?? 0),
      calificacion_promedio: f.calificacion_promedio !== null ? Number(f.calificacion_promedio) : null,
      seguridad_promedio: f.seguridad_promedio !== null ? Number(f.seguridad_promedio) : null,
      pct_accesibilidad_fisica: Number(f.pct_accesibilidad_fisica ?? 0),
      distribucion_paises: paises,
    };
  });

  const filas = tipoFiltro
    ? normalizadas.filter((f) => f.tipo_elemento === tipoFiltro)
    : normalizadas;

  const totalActividad = filas.reduce((acc, f) => acc + f.total_actividad, 0);
  const totalCredenciales = filas.reduce((acc, f) => acc + f.credenciales_emitidas, 0);

  const conCalif = filas.filter((f) => f.calificacion_promedio !== null);
  const promedioCalificacion = conCalif.length
    ? Number((conCalif.reduce((a, f) => a + f.calificacion_promedio, 0) / conCalif.length).toFixed(2))
    : null;

  const conSeg = filas.filter((f) => f.seguridad_promedio !== null);
  const promedioSeguridad = conSeg.length
    ? Number((conSeg.reduce((a, f) => a + f.seguridad_promedio, 0) / conSeg.length).toFixed(2))
    : null;

  const conActividad = filas.filter((f) => f.total_actividad > 0);
  const promedioAccesibilidad = conActividad.length
    ? Number((conActividad.reduce((a, f) => a + f.pct_accesibilidad_fisica, 0) / conActividad.length).toFixed(2))
    : 0;

  const mapaPaises = new Map();
  for (const f of filas) {
    for (const [pais, cantidad] of Object.entries(f.distribucion_paises ?? {})) {
      mapaPaises.set(pais, (mapaPaises.get(pais) ?? 0) + Number(cantidad));
    }
  }
  const distribucionPaisesGlobal = [...mapaPaises.entries()]
    .map(([pais, cantidad]) => ({ pais, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad);

  return {
    filtros: { estado, municipio, fecha_inicio: fechaInicio, fecha_fin: fechaFin, tipo: tipoFiltro || null },
    resumen: {
      total_elementos: filas.length,
      total_actividad: totalActividad,
      total_credenciales: totalCredenciales,
      promedio_calificacion: promedioCalificacion,
      promedio_seguridad: promedioSeguridad,
      promedio_accesibilidad: promedioAccesibilidad,
    },
    distribucion_paises_global: distribucionPaisesGlobal,
    filas,
  };
}