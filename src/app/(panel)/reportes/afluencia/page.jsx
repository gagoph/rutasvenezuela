'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — I-11 Reporte de afluencia, calidad y seguridad percibida (REQ-REP-02)
import { useEffect, useState } from 'react';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { Download, Printer } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Sector,
  Rectangle,
} from 'recharts';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput } from '@/components/ui/Formulario';
import { btnPrimario, btnSecundario } from '@/modulos/territorio/estilos';
import { llamar, conParametros } from '@/lib/cliente';

const fuenteGraficos = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const COLORES_PAISES = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#e11d48', '#0891b2', '#4f46e5', '#65a30d'];
const RADIAN = Math.PI / 180;

function formatoPaises(obj) {
  const entradas = Object.entries(obj ?? {});
  if (entradas.length === 0) return 'Sin registros';
  return entradas
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([p, c]) => `${p}: ${c}`)
    .join(' · ');
}

function exportarCSV(filas) {
  const encabezados = [
    'Tipo',
    'Estado',
    'Municipio',
    'Elemento',
    'Actividad (Recorridos/Visitas)',
    'Credenciales emitidas',
    'Calificacion promedio',
    'Seguridad promedio',
    'Pct accesibilidad fisica',
    'Distribucion paises',
  ];
  const escapar = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lineas = [
    encabezados.map(escapar).join(','),
    ...filas.map((f) =>
      [
        f.tipo_elemento,
        f.nombre_estado,
        f.nombre_municipio,
        f.nombre_elemento,
        f.total_actividad,
        f.credenciales_emitidas,
        f.calificacion_promedio ?? '',
        f.seguridad_promedio ?? '',
        f.pct_accesibilidad_fisica,
        formatoPaises(f.distribucion_paises),
      ]
        .map(escapar)
        .join(','),
    ),
  ];
  const blob = new Blob([`\uFEFF${lineas.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `reporte_afluencia_seguridad_${new Date().toISOString().slice(0, 10)}.csv`;
  enlace.click();
  URL.revokeObjectURL(url);
}

function TarjetaKPI({ titulo, valor, subtitulo }) {
  return (
    <div className="rounded-xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{titulo}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-slate-900">{valor}</p>
      {subtitulo && <p className="mt-0.5 text-xs text-slate-500">{subtitulo}</p>}
    </div>
  );
}

function BarraElevada(props) {
  const { x, y, width, height, fill } = props;
  if (!height || height <= 0) return null;
  return (
    <g style={{ filter: 'drop-shadow(0 6px 8px rgba(15, 23, 42, 0.22))' }}>
      <Rectangle
        x={x - 1}
        y={Math.max(0, y - 4)}
        width={width + 2}
        height={height + 4}
        fill={fill}
        radius={[7, 7, 0, 0]}
      />
    </g>
  );
}

function TooltipBarras({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  return (
    <div
      className={`${fuenteGraficos.className} rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs`}
    >
      <div className="mb-1 flex items-center gap-2">
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            item?.tipo === 'Ruta' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
          }`}
        >
          {item?.tipo}
        </span>
        <span className="text-[11px] text-slate-500">{item?.ubicacion}</span>
      </div>
      <p className="text-sm font-bold text-slate-900">{item?.nombreCompleto}</p>
      <div className="mt-2 space-y-1 border-t border-slate-100 pt-1.5 text-xs">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: entry.dataKey === 'Actividad' ? '#059669' : '#2563eb' }}
              />
              {entry.name}
            </span>
            <span className="font-bold tabular-nums text-slate-900">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TooltipPaises({ active, payload, total }) {
  if (!active || !payload?.length) return null;
  const dato = payload[0];
  const pct = total > 0 ? ((Number(dato.value) / total) * 100).toFixed(1) : '0.0';
  return (
    <div
      className={`${fuenteGraficos.className} rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xs`}
    >
      <p className="font-bold text-slate-900">{dato.name}</p>
      <p className="mt-0.5 tabular-nums text-slate-600">
        <strong className="text-slate-900">{dato.value}</strong> visitante(s) · {pct}%
      </p>
    </div>
  );
}

export default function PaginaReporteAfluencia() {
  const [opciones, setOpciones] = useState({ estados: [], municipios: [] });
  const [filtros, setFiltros] = useState({
    estado: '',
    municipio: '',
    fecha_inicio: '',
    fecha_fin: '',
    tipo: '',
  });
  const [reporte, setReporte] = useState(null);
  const [paisActivo, setPaisActivo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  async function cargarReporte(f = filtros) {
    setError(null);
    setCargando(true);
    const url = conParametros('/api/reportes/afluencia', f);
    const r = await llamar(url);
    setCargando(false);
    if (!r.ok) {
      setReporte(null);
      return setError(r.error);
    }
    setPaisActivo(null);
    setReporte(r.datos);
  }

  useEffect(() => {
    llamar('/api/reportes/afluencia?modo=opciones').then((r) => {
      if (r.ok) setOpciones(r.datos);
    });
    cargarReporte({ estado: '', municipio: '', fecha_inicio: '', fecha_fin: '', tipo: '' });
  }, []);

  const municipiosFiltrados = filtros.estado
    ? opciones.municipios.filter((m) => m.nombre_estado === filtros.estado)
    : opciones.municipios;

  const datosBarras = (reporte?.filas ?? [])
    .slice(0, 10)
    .map((f) => {
      const prefijo = f.tipo_elemento === 'Ruta' ? '[R] ' : '[H] ';
      const base = f.nombre_elemento.length > 18 ? `${f.nombre_elemento.slice(0, 18)}…` : f.nombre_elemento;
      return {
        nombre: `${prefijo}${base}`,
        nombreCompleto: f.nombre_elemento,
        tipo: f.tipo_elemento,
        ubicacion: `${f.nombre_municipio}, ${f.nombre_estado}`,
        Actividad: f.total_actividad,
        Credenciales: f.credenciales_emitidas,
      };
    });

  const datosPaises = reporte?.distribucion_paises_global ?? [];
  const totalVisitantesPaises = datosPaises.reduce((acc, p) => acc + Number(p.cantidad ?? 0), 0);
  const paisEnfocado = paisActivo !== null ? datosPaises[paisActivo] : null;

  function renderPorcionDona(props) {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, midAngle, index, isActive } = props;
    const activo = isActive || index === paisActivo;
    const hayFoco = paisActivo !== null;
    const desplazamiento = activo ? 8 : 0;
    const dx = Math.cos(-midAngle * RADIAN) * desplazamiento;
    const dy = Math.sin(-midAngle * RADIAN) * desplazamiento;

    return (
      <g
        style={{
          transform: `translate(${dx}px, ${dy}px)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
          filter: activo ? 'drop-shadow(0 8px 10px rgba(15, 23, 42, 0.24))' : 'none',
          opacity: hayFoco && !activo ? 0.58 : 1,
          cursor: 'pointer',
        }}
      >
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={activo ? innerRadius - 2 : innerRadius}
          outerRadius={activo ? outerRadius + 5 : outerRadius}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
          stroke="#ffffff"
          strokeWidth={2}
        />
      </g>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
        <p className="text-sm text-gray-600">
          Indicadores consolidados de recorridos, visitas, credenciales, calidad, seguridad percibida, accesibilidad física y procedencia por país (REQ-REP-02).
        </p>
        <div className="flex shrink-0 gap-2 print:hidden">
          <button
            type="button"
            disabled={!reporte?.filas?.length}
            onClick={() => exportarCSV(reporte.filas)}
            className={btnSecundario}
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={btnPrimario}
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <Aviso>{error}</Aviso>

      {/* Filtros */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          cargarReporte();
        }}
        className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-6 items-end print:hidden"
      >
        <Campo etiqueta="Estado">
          <select
            className={estiloInput}
            value={filtros.estado}
            onChange={(e) => setFiltros({ ...filtros, estado: e.target.value, municipio: '' })}
          >
            <option value="">Todos</option>
            {opciones.estados.map((est) => (
              <option key={est} value={est}>{est}</option>
            ))}
          </select>
        </Campo>

        <Campo etiqueta="Municipio">
          <select
            className={estiloInput}
            value={filtros.municipio}
            onChange={(e) => setFiltros({ ...filtros, municipio: e.target.value })}
          >
            <option value="">Todos</option>
            {municipiosFiltrados.map((m) => (
              <option key={`${m.nombre_estado}|${m.nombre_municipio}`} value={m.nombre_municipio}>
                {m.nombre_municipio}
              </option>
            ))}
          </select>
        </Campo>

        <Campo etiqueta="Tipo">
          <select
            className={estiloInput}
            value={filtros.tipo}
            onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value })}
          >
            <option value="">Rutas y Hitos</option>
            <option value="Ruta">Solo Rutas</option>
            <option value="Hito">Solo Hitos</option>
          </select>
        </Campo>

        <Campo etiqueta="Desde">
          <input
            type="date"
            className={estiloInput}
            value={filtros.fecha_inicio}
            onChange={(e) => setFiltros({ ...filtros, fecha_inicio: e.target.value })}
          />
        </Campo>

        <Campo etiqueta="Hasta">
          <input
            type="date"
            className={estiloInput}
            value={filtros.fecha_fin}
            onChange={(e) => setFiltros({ ...filtros, fecha_fin: e.target.value })}
          />
        </Campo>

        <div className="flex gap-2">
          <button type="submit" disabled={cargando} className={`${btnPrimario} flex-1`}>
            {cargando ? 'Cargando…' : 'Aplicar'}
          </button>
          <button
            type="button"
            className={btnSecundario}
            onClick={() => {
              const vacio = { estado: '', municipio: '', fecha_inicio: '', fecha_fin: '', tipo: '' };
              setFiltros(vacio);
              cargarReporte(vacio);
            }}
          >
            Limpiar
          </button>
        </div>
      </form>

      {cargando && !reporte && <p className="text-sm text-gray-500">Calculando indicadores…</p>}

      {reporte && (
        <>
          {/* KPIs */}
          <div className={`${fuenteGraficos.className} grid grid-cols-2 gap-3 lg:grid-cols-5`}>
            <TarjetaKPI
              titulo="Actividad total"
              valor={reporte.resumen.total_actividad}
              subtitulo={`En ${reporte.resumen.total_elementos} elemento(s)`}
            />
            <TarjetaKPI
              titulo="Credenciales"
              valor={reporte.resumen.total_credenciales}
              subtitulo="Emitidas en el período"
            />
            <TarjetaKPI
              titulo="Calidad promedio"
              valor={reporte.resumen.promedio_calificacion !== null ? `${reporte.resumen.promedio_calificacion} / 5` : '—'}
              subtitulo="Evaluaciones de visitantes"
            />
            <TarjetaKPI
              titulo="Seguridad percibida"
              valor={reporte.resumen.promedio_seguridad !== null ? `${reporte.resumen.promedio_seguridad} / 5` : '—'}
              subtitulo="Índice promedio"
            />
            <TarjetaKPI
              titulo="Accesibilidad física"
              valor={`${reporte.resumen.promedio_accesibilidad}%`}
              subtitulo="Visitantes con requerimiento"
            />
          </div>

          {/* Gráficos interactivos */}
          <div
            className={`${fuenteGraficos.className} grid grid-cols-1 gap-4 lg:grid-cols-3`}
            style={{ fontFamily: fuenteGraficos.style.fontFamily }}
          >
            {/* Gráfico de barras */}
            <div className="lg:col-span-2 rounded-xl border border-gray-200/90 bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300/80 hover:shadow-lg">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-slate-900">
                    Afluencia y credenciales por ruta / hito
                  </h2>
                  <p className="text-xs text-slate-500">Top 10 elementos · [R] Ruta · [H] Hito</p>
                </div>
                <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                    Actividad
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-600" />
                    Credenciales
                  </span>
                </div>
              </div>

              {datosBarras.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">Sin datos para graficar.</p>
              ) : (
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={datosBarras} margin={{ top: 12, right: 12, left: -10, bottom: 38 }} barGap={5}>
                      <defs>
                        <linearGradient id="gradActividad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" />
                          <stop offset="100%" stopColor="#047857" />
                        </linearGradient>
                        <linearGradient id="gradCredenciales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" />
                          <stop offset="100%" stopColor="#1d4ed8" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="nombre"
                        angle={-22}
                        textAnchor="end"
                        interval={0}
                        height={68}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                        tick={{
                          fontSize: 11,
                          fontWeight: 500,
                          fill: '#475569',
                          fontFamily: fuenteGraficos.style.fontFamily,
                        }}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 11,
                          fontWeight: 500,
                          fill: '#64748b',
                          fontFamily: fuenteGraficos.style.fontFamily,
                        }}
                      />
                      <Tooltip
                        content={<TooltipBarras />}
                        cursor={{ fill: 'rgba(16, 185, 129, 0.07)', radius: 8 }}
                      />
                      <Bar
                        dataKey="Actividad"
                        fill="url(#gradActividad)"
                        radius={[6, 6, 0, 0]}
                        activeBar={<BarraElevada />}
                        animationDuration={500}
                      />
                      <Bar
                        dataKey="Credenciales"
                        fill="url(#gradCredenciales)"
                        radius={[6, 6, 0, 0]}
                        activeBar={<BarraElevada />}
                        animationDuration={550}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Gráfico circular (dona interactiva) */}
            <div className="flex flex-col rounded-xl border border-gray-200/90 bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300/80 hover:shadow-lg">
              <div className="mb-2">
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Procedencia por país
                </h2>
                <p className="text-xs text-slate-500">Pasa el cursor sobre una porción o país</p>
              </div>

              {datosPaises.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">Sin visitantes registrados en este filtro.</p>
              ) : (
                <>
                  <div className="relative h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={datosPaises}
                          dataKey="cantidad"
                          nameKey="pais"
                          cx="50%"
                          cy="50%"
                          innerRadius={54}
                          outerRadius={82}
                          paddingAngle={2}
                          shape={renderPorcionDona}
                          onMouseEnter={(_, idx) => setPaisActivo(idx)}
                          onMouseLeave={() => setPaisActivo(null)}
                          animationDuration={500}
                        >
                          {datosPaises.map((entry, idx) => (
                            <Cell key={entry.pais} fill={COLORES_PAISES[idx % COLORES_PAISES.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<TooltipPaises total={totalVisitantesPaises} />} />
                      </PieChart>
                    </ResponsiveContainer>

                    {/* Indicador central reactivo */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                      <span className="max-w-[96px] truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {paisEnfocado ? paisEnfocado.pais : 'Total'}
                      </span>
                      <span className="text-2xl font-bold tabular-nums text-slate-900">
                        {paisEnfocado ? paisEnfocado.cantidad : totalVisitantesPaises}
                      </span>
                      <span className="text-[11px] font-medium text-emerald-700">
                        {paisEnfocado && totalVisitantesPaises > 0
                          ? `${((paisEnfocado.cantidad / totalVisitantesPaises) * 100).toFixed(1)}%`
                          : 'visitantes'}
                      </span>
                    </div>
                  </div>

                  {/* Leyenda interactiva sin cortes */}
                  <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-3">
                    {datosPaises.map((p, idx) => {
                      const activo = paisActivo === idx;
                      const pct = totalVisitantesPaises > 0
                        ? ((p.cantidad / totalVisitantesPaises) * 100).toFixed(0)
                        : '0';
                      return (
                        <button
                          key={p.pais}
                          type="button"
                          onMouseEnter={() => setPaisActivo(idx)}
                          onMouseLeave={() => setPaisActivo(null)}
                          className={`flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left text-xs transition-all duration-150 ${
                            activo
                              ? 'bg-slate-100 font-semibold text-slate-900 shadow-xs -translate-y-0.5'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: COLORES_PAISES[idx % COLORES_PAISES.length] }}
                            />
                            <span className="truncate">{p.pais}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-[11px] text-slate-500">
                            {p.cantidad} ({pct}%)
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Tabla detallada */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Elemento</th>
                  <th className="px-4 py-3">Ubicación</th>
                  <th className="px-4 py-3 text-right">Actividad</th>
                  <th className="px-4 py-3 text-right">Credenciales</th>
                  <th className="px-4 py-3 text-right">Calidad</th>
                  <th className="px-4 py-3 text-right">Seguridad</th>
                  <th className="px-4 py-3 text-right">Acc. física</th>
                  <th className="px-4 py-3">Distribución por países</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reporte.filas.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                      No se encontraron resultados con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  reporte.filas.map((f) => (
                    <tr key={`${f.tipo_elemento}|${f.nombre_estado}|${f.nombre_municipio}|${f.nombre_elemento}`} className="hover:bg-gray-50">
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                            f.tipo_elemento === 'Ruta'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {f.tipo_elemento}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{f.nombre_elemento}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-600">
                        {f.nombre_municipio}, {f.nombre_estado}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-gray-900">{f.total_actividad}</td>
                      <td className="px-4 py-2.5 text-right text-gray-800">{f.credenciales_emitidas}</td>
                      <td className="px-4 py-2.5 text-right text-gray-800">
                        {f.calificacion_promedio !== null ? f.calificacion_promedio.toFixed(2) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {f.seguridad_promedio !== null ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              f.seguridad_promedio < 3
                                ? 'bg-red-100 text-red-800'
                                : f.seguridad_promedio < 4
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {f.seguridad_promedio.toFixed(2)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-gray-700">
                        {f.pct_accesibilidad_fisica.toFixed(1)}%
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-600">{formatoPaises(f.distribucion_paises)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}