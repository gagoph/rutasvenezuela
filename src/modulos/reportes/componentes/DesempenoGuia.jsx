'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// G-02 Reporte de desempeño y contrataciones del guía (REQ-REP-04).
// Rol interesado: el guía, para saber cuánto trabajo y cuánto ingreso le dejaron sus experiencias
// en el mes, qué idiomas le piden más y cómo califican los visitantes las rutas donde trabaja.
// El administrador lo usa para comparar guías (elige el guía en el filtro).
// Todo lo calcula fn_reporte_desempeno_guia (07, paso 11); aquí solo se muestra.
// Filtros en la URL: ?mes=AAAA-MM y, para el administrador, ?guia=rtn|licencia.
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import BotonImprimir from '@/components/ui/BotonImprimir';
import { Campo, estiloInput } from '@/components/ui/Formulario';
import { TarjetaIndicador } from '@/components/ui/reportes/TarjetaIndicador';
import { GraficoBarras, COLOR } from '@/components/ui/reportes/GraficoBarras';
import { RecuadroDatosSalida } from '@/components/ui/reportes/RecuadroDatosSalida';
import { CalificacionEstrellas } from '@/components/ui/dominio/CalificacionEstrellas';
import { useParametro } from '@/lib/useParametro';
import { conParametros } from '@/lib/cliente';
import { bolivares, decimal, mayuscula, nombreMes } from './formato';

const DATOS_SALIDA = [
  { campo: 'Guía', definicion: 'Nombres y apellidos, RTN, código de licencia, zona asignada, tarifa horaria e idiomas que habla el guía.' },
  { campo: 'Mes', definicion: 'Mes del reporte. Una credencial cuenta en el mes de su fecha y hora programada.' },
  { campo: 'Experiencias dirigidas', definicion: 'Experiencias que dirige el guía y que tuvieron al menos un grupo en el mes.' },
  { campo: 'Grupos', definicion: 'Conjuntos de credenciales no canceladas de una misma experiencia con la misma fecha y hora programada.' },
  { campo: 'Turistas guiados', definicion: 'Suma de los beneficiarios de las credenciales no canceladas de sus grupos.' },
  { campo: 'Credenciales validadas', definicion: 'Credenciales canjeadas en el mes en las que el guía es el validador (de hito o de experiencia).' },
  { campo: 'Ingreso estimado', definicion: 'Grupos × duración estimada de la ruta (h) × tarifa horaria del guía, en bolívares.' },
  { campo: 'Experiencia / Ruta', definicion: 'Título de la experiencia y la ruta en la que transcurre (nombre, municipio y estado de origen).' },
  { campo: 'Duración estimada (h)', definicion: 'Duración estimada de la ruta, en horas.' },
  { campo: 'Calificación promedio de la ruta', definicion: 'Promedio (1 a 5) de las evaluaciones de recorridos completados de esa ruta, de todos los meses.' },
  { campo: 'Idiomas más demandados', definicion: 'Turistas de sus grupos según el idioma nativo del visitante que compró la credencial.' },
  { campo: 'Rutas a las que estoy adscrito', definicion: 'Rutas donde el guía está adscrito, con su calificación promedio y el número de evaluaciones.' },
];

function Seccion({ titulo, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-gray-200 bg-white p-4 ${className}`}>
      <h2 className="mb-3 text-base font-semibold text-gray-900">{titulo}</h2>
      {children}
    </section>
  );
}

const Vacio = ({ children }) => <p className="text-sm text-gray-500">{children}</p>;

/** Barras de calificación en escala fija de 0 a 5 (el gráfico de barras general ajusta el eje solo). */
function BarrasCalificacion({ rutas }) {
  return (
    <ul className="space-y-2.5">
      {rutas.map((a) => (
        <li key={`${a.nombre_estado}|${a.nombre_municipio}|${a.nombre_ruta}`} className="grid grid-cols-[minmax(0,12rem)_1fr_3rem] items-center gap-3 text-sm">
          <span className="truncate text-gray-700" title={`${a.nombre_ruta} (${region(a)})`}>{a.nombre_ruta}</span>
          <span className="h-4 rounded bg-gray-100">
            <span className="block h-4 rounded" style={{ width: `${(Number(a.calificacion ?? 0) / 5) * 100}%`, backgroundColor: COLOR.acento }} />
          </span>
          <span className="text-right tabular-nums text-gray-700">{a.calificacion === null ? '—' : decimal(a.calificacion)}</span>
        </li>
      ))}
    </ul>
  );
}
const region = (r) => `${r.nombre_municipio}, ${r.nombre_estado}`;

function Reporte({ r }) {
  const g = r.guia;
  const ind = r.indicadores;
  const tarifa = Number(g.tarifa_horaria);
  const ejemplo = r.experiencias[0];

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-gray-900">{g.nombres} {g.apellidos}</h2>
          <p className="text-sm text-gray-600">Mes del reporte: <strong>{mayuscula(nombreMes(r.mes))}</strong></p>
        </div>
        <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="inline text-gray-500">RTN: </dt><dd className="inline">{g.num_rtn}</dd></div>
          <div><dt className="inline text-gray-500">Licencia: </dt><dd className="inline">{g.cod_licencia}</dd></div>
          <div><dt className="inline text-gray-500">Tarifa horaria: </dt><dd className="inline">{bolivares(tarifa)}/h</dd></div>
          <div className="sm:col-span-2"><dt className="inline text-gray-500">Zona asignada: </dt><dd className="inline">{g.zona}</dd></div>
          <div><dt className="inline text-gray-500">Idiomas: </dt><dd className="inline">{g.idiomas.join(', ') || '—'}</dd></div>
        </dl>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <TarjetaIndicador etiqueta="Experiencias dirigidas" cifra={ind.experiencias} nota="con grupos en el mes" />
        <TarjetaIndicador etiqueta="Grupos" cifra={ind.grupos} nota="misma fecha y hora" />
        <TarjetaIndicador etiqueta="Turistas guiados" cifra={ind.turistas} nota="beneficiarios" />
        <TarjetaIndicador etiqueta="Credenciales validadas" cifra={ind.credenciales_validadas} nota="canjeadas por el guía" />
        <TarjetaIndicador etiqueta="Ingreso estimado (Bs.)" cifra={bolivares(ind.ingreso_estimado).replace(' Bs.', '')} nota="grupos × horas × tarifa" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Seccion titulo="Idiomas más demandados">
          {r.idiomas.length
            ? <GraficoBarras datos={r.idiomas} categoria="idioma" horizontal alto={Math.max(140, 48 * r.idiomas.length)}
                series={[{ clave: 'turistas', nombre: 'Turistas', color: COLOR.secundario }]} />
            : <Vacio>No hubo turistas en este mes.</Vacio>}
          <p className="mt-2 text-xs text-gray-500">Según el idioma nativo del visitante que compró la credencial.</p>
        </Seccion>
        <Seccion titulo="Calificación promedio de sus rutas adscritas">
          {r.rutas_adscritas.some((a) => a.calificacion !== null)
            ? <BarrasCalificacion rutas={r.rutas_adscritas} />
            : <Vacio>Sus rutas todavía no tienen evaluaciones.</Vacio>}
          <p className="mt-2 text-xs text-gray-500">Escala de 0 a 5. Promedio de las evaluaciones de recorridos completados; «—» si la ruta no tiene evaluaciones.</p>
        </Seccion>
      </div>

      <Seccion titulo="Experiencias dirigidas en el mes">
        {r.experiencias.length === 0 ? <Vacio>El guía no tuvo grupos en {nombreMes(r.mes)}.</Vacio> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-600">
                  <th className="py-2 pr-3 font-medium">Experiencia</th>
                  <th className="py-2 pr-3 font-medium">Ruta</th>
                  <th className="py-2 pr-3 text-right font-medium">Duración estimada (h)</th>
                  <th className="py-2 pr-3 text-right font-medium">Grupos</th>
                  <th className="py-2 pr-3 text-right font-medium">Turistas</th>
                  <th className="py-2 pr-3 font-medium">Calificación promedio de la ruta</th>
                  <th className="py-2 text-right font-medium">Ingreso estimado</th>
                </tr>
              </thead>
              <tbody>
                {r.experiencias.map((e) => (
                  <tr key={`${e.titulo}|${e.fecha_activacion}`} className="border-b border-gray-100">
                    <td className="py-2 pr-3">{e.titulo}</td>
                    <td className="py-2 pr-3">{e.nombre_ruta}<span className="block text-xs text-gray-500">{region(e)}</span></td>
                    <td className="py-2 pr-3 text-right tabular-nums">{decimal(e.duracion_horas)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{e.grupos}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{e.turistas}</td>
                    <td className="py-2 pr-3">
                      {e.calificacion === null ? <span className="text-gray-500">Sin evaluaciones</span> : (
                        <span className="inline-flex items-center gap-2">
                          <CalificacionEstrellas valor={Number(e.calificacion)} />
                          <span className="tabular-nums">{decimal(e.calificacion)}</span>
                          <span className="text-xs text-gray-500">({e.total_evaluaciones})</span>
                        </span>)}
                    </td>
                    <td className="py-2 text-right tabular-nums">{bolivares(e.ingreso)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className="py-2 pr-3" colSpan={3}>Total del mes</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{ind.grupos}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{ind.turistas}</td>
                  <td />
                  <td className="py-2 text-right tabular-nums">{bolivares(ind.ingreso_estimado)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <div className="mt-3 space-y-1 rounded bg-gray-50 px-3 py-2 text-sm text-gray-700">
          <p><strong>Ingreso estimado = grupos × duración estimada de la ruta × tarifa horaria</strong>
            {ejemplo && <> (por ejemplo: {ejemplo.grupos} {ejemplo.grupos === 1 ? 'grupo' : 'grupos'} × {decimal(ejemplo.duracion_horas)} h × {bolivares(tarifa)}/h = {bolivares(ejemplo.ingreso)})</>}.</p>
          <p className="text-gray-600">Un grupo es el conjunto de credenciales no canceladas de una experiencia con la misma fecha y hora programada.</p>
        </div>
      </Seccion>

      <Seccion titulo="Rutas a las que estoy adscrito">
        {r.rutas_adscritas.length === 0 ? <Vacio>El guía no está adscrito a ninguna ruta.</Vacio> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-600">
                <th className="py-2 pr-3 font-medium">Ruta</th>
                <th className="py-2 pr-3 font-medium">Origen</th>
                <th className="py-2 font-medium">Calificación promedio</th>
              </tr>
            </thead>
            <tbody>
              {r.rutas_adscritas.map((a) => (
                <tr key={`${a.nombre_estado}|${a.nombre_municipio}|${a.nombre_ruta}`} className="border-b border-gray-100">
                  <td className="py-2 pr-3">{a.nombre_ruta}</td>
                  <td className="py-2 pr-3">{region(a)}</td>
                  <td className="py-2">
                    {a.calificacion === null ? <span className="text-gray-500">Sin evaluaciones</span> : (
                      <span className="inline-flex items-center gap-2">
                        <CalificacionEstrellas valor={Number(a.calificacion)} />
                        <span className="tabular-nums">{decimal(a.calificacion)}</span>
                        <span className="text-xs text-gray-500">({a.total_evaluaciones} {a.total_evaluaciones === 1 ? 'evaluación' : 'evaluaciones'})</span>
                      </span>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Seccion>

      <div className="print:hidden"><RecuadroDatosSalida campos={DATOS_SALIDA} /></div>
    </div>
  );
}

export default function DesempenoGuia({ esAdministrador }) {
  const [mes, setMes] = useParametro('mes', '');
  const [guia, setGuia] = useParametro('guia', '');
  const clave = `${guia}#${mes}`;
  // La respuesta guarda de qué filtros es: mientras no coincida, está cargando.
  const [estado, setEstado] = useState({ clave: null, datos: null, error: null });
  const cargando = estado.clave !== clave;

  useEffect(() => {
    const control = new AbortController();
    fetch(conParametros('/api/reportes/desempeno-guia', { mes, guia }), { signal: control.signal })
      .then(async (r) => {
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.error || 'No se pudo cargar el reporte');
        setEstado({ clave, datos, error: null });
      })
      .catch((e) => { if (e.name !== 'AbortError') setEstado({ clave, datos: null, error: e.message }); });
    return () => control.abort();
  }, [mes, guia, clave]);

  const datos = estado.datos;
  const reporte = datos?.reporte;
  // Meses del filtro: los que tuvieron actividad, más el actual
  const meses = reporte
    ? [...new Set([datos.mes_actual, ...reporte.meses, reporte.mes])].sort().reverse()
    : [];
  const guiaElegido = reporte ? `${reporte.guia.num_rtn}|${reporte.guia.cod_licencia}` : guia;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          {esAdministrador && (
            <Campo etiqueta="Guía">
              <select className={estiloInput} value={guiaElegido} onChange={(e) => setGuia(e.target.value || null)}
                disabled={!datos?.guias}>
                {(datos?.guias ?? []).map((x) => (
                  <option key={`${x.num_rtn}|${x.cod_licencia}`} value={`${x.num_rtn}|${x.cod_licencia}`}>
                    {x.apellidos}, {x.nombres} ({x.num_rtn})
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <Campo etiqueta="Mes">
            <select className={estiloInput} value={reporte?.mes ?? mes} onChange={(e) => setMes(e.target.value || null)}
              disabled={!reporte}>
              {meses.map((m) => (
                <option key={m} value={m}>{nombreMes(m)}{m === datos.mes_actual ? ' (mes actual)' : ''}</option>
              ))}
            </select>
          </Campo>
        </div>
        <BotonImprimir />
      </div>

      {cargando && <p className="text-sm text-gray-500">Cargando…</p>}
      {!cargando && estado.error && <Aviso>{estado.error}</Aviso>}
      {!cargando && reporte && <Reporte r={reporte} />}
    </div>
  );
}
