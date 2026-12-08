// Autor: Samuel Sangroni (C.I. 30.849.206)
// Componentes de V-02: Alerta de seguridad (REQ-FVA-03), Valoraciones (REQ-CON-04) y Promociones vigentes.
import Link from 'next/link';
import { ShieldAlert, Star, Tag } from 'lucide-react';
import Aviso from '@/components/ui/Aviso';
import { consultar } from '@/lib/db';
import { bs, fecha } from '@/lib/formato';


function formatearFecha(v) {
  if (!v) return "—";
  const iso = v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
  return fecha(iso);
}

export async function AlertaSeguridadRuta({ clave }) {
  let alertas = [];
  try {
    alertas = await consultar(
      'SELECT tipo_alerta, elemento, severidad, detalle, valor_seguridad FROM fn_alerta_seguridad_ruta($1, $2, $3)',
      [clave.nombre_estado, clave.nombre_municipio, clave.nombre_ruta],
    );
  } catch {
    return null;
  }

  if (alertas.length === 0) return null;

  return (
    <section
      aria-label="Alertas de seguridad de la ruta"
      className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-sm text-amber-950"
    >
      <div className="flex items-center gap-2 font-semibold text-amber-900">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
        <span>Alertas de seguridad activas en esta ruta ({alertas.length})</span>
      </div>
      <ul className="mt-2 space-y-1.5 text-xs">
        {alertas.map((a, i) => (
          <li key={`${a.tipo_alerta}-${a.elemento}-${i}`} className="rounded-lg bg-white/80 px-3 py-2 border border-amber-200">
            <span className="font-semibold text-amber-900">{a.elemento}</span>
            <span className="ml-2 rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-medium uppercase text-amber-900">
              {a.severidad}
            </span>
            {a.valor_seguridad !== null && (
              <span className="ml-2 font-medium text-red-700">
                Seguridad: {Number(a.valor_seguridad).toFixed(2)} / 5
              </span>
            )}
            <p className="mt-0.5 text-gray-700">{a.detalle}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function EvaluacionesRuta({ clave }) {
  let filas = [];
  let error = null;
  try {
    filas = await consultar(
      'SELECT cod_resena, calificacion, indice_seguridad, fecha_emision, opinion, visitante, fecha_recorrido FROM fn_evaluaciones_ruta($1, $2, $3)',
      [clave.nombre_estado, clave.nombre_municipio, clave.nombre_ruta],
    );
  } catch {
    error = 'No se pudieron cargar las valoraciones de esta ruta.';
  }

  return (
    <div className="space-y-3">
      <Aviso>{error}</Aviso>
      {filas.length === 0 ? (
        <p className="text-sm text-gray-500">Esta ruta aún no tiene valoraciones verificadas.</p>
      ) : (
        <ul className="space-y-2.5">
          {filas.map((ev) => (
            <li key={ev.cod_resena} className="rounded-xl border border-gray-200 bg-white p-4 text-sm space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-gray-900">{ev.visitante}</span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                    <Star className="h-3.5 w-3.5" />
                    Calidad: {ev.calificacion} / 5
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      ev.indice_seguridad < 3
                        ? 'bg-red-100 text-red-800'
                        : ev.indice_seguridad < 4
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    Seguridad: {ev.indice_seguridad} / 5
                  </span>
                  <span className="text-gray-500">{formatearFecha(ev.fecha_emision)}</span>
                </div>
              </div>
              {ev.opinion && <p className="text-gray-700">{ev.opinion}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export async function PromocionesRuta({ clave, rol }) {
  let filas = [];
  let error = null;
  try {
    filas = await consultar(
      `SELECT titulo, fecha_activacion, fecha_vencimiento, descripcion, precio_total,
              porcentaje_descuento, precio_final, cupo_minimo, cupo_maximo,
              codigo_promocional, comercio_promotor, guia_responsable
         FROM fn_promociones_vigentes_ruta($1, $2, $3)`,
      [clave.nombre_estado, clave.nombre_municipio, clave.nombre_ruta],
    );
  } catch {
    error = 'No se pudieron consultar las promociones vigentes de esta ruta.';
  }

  return (
    <div className="space-y-3">
      <Aviso>{error}</Aviso>
      {filas.length === 0 ? (
        <p className="text-sm text-gray-500">No hay experiencias promocionales vigentes para esta ruta en este momento.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filas.map((p) => (
            <article key={`${p.titulo}|${p.fecha_activacion}`} className="rounded-xl border border-gray-200 bg-white p-4 text-sm space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-gray-900">{p.titulo}</h3>
                  {p.codigo_promocional && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800">
                      <Tag className="h-3 w-3" />
                      {p.codigo_promocional}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-700">{bs(Number(p.precio_final ?? 0))}</p>
                  {Number(p.porcentaje_descuento) > 0 && (
                    <p className="text-xs text-gray-500">
                      -{Number(p.porcentaje_descuento)}% (base {bs(Number(p.precio_total ?? 0))})
                    </p>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-600">{p.descripcion}</p>
              <p className="text-xs text-gray-600">
                Promotor: <strong>{p.comercio_promotor}</strong> · Guía: <strong>{p.guia_responsable}</strong>
              </p>
              <div className="flex items-center justify-between border-t border-gray-100 pt-2 text-xs text-gray-500">
                <span>
                  Vigente: {formatearFecha(p.fecha_activacion)} al {formatearFecha(p.fecha_vencimiento)} · Cupos {p.cupo_minimo}–{p.cupo_maximo}
                </span>
                {rol === 'visitante' && (
                  <Link href="/credenciales/comprar" className="font-semibold text-emerald-700 hover:underline">
                    Reservar →
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
