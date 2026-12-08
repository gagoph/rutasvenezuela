// Responsable: Andrés Castellanos — detalle de una ruta con sus pestañas (CRUD-06, CON-03, CON-06, FVA-01).
// Las pestañas Evaluaciones (CON-04), Promociones (CON-07) y el aviso de seguridad (FVA-03) son de Samuel
// y se agregan aquí importando sus componentes desde modulos/comercial/componentes/.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import BotonEliminarRuta from '@/modulos/rutas/componentes/BotonEliminarRuta';
import { estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { claveDeRuta, rutaDeClave } from '@/modulos/rutas/clave';
import { obtenerRuta, serviciosEnRuta, paradasEnRuta, agendaCultural } from '@/modulos/rutas/consultas';
import { puedeGestionarRuta } from '@/modulos/rutas/permisos';
import { leerSesion } from '@/lib/sesion';
import { ErrorApi } from '@/lib/api';
import { AlertaSeguridadRuta, EvaluacionesRuta, PromocionesRuta } from '@/modulos/comercial/componentes/DetalleRutaComercial';

const PESTANAS = [
  ['itinerario', 'Itinerario'], ['agenda', 'Agenda cultural'], ['servicios', 'Servicios en ruta'], ['paradas', 'Paradas y transbordo'], ['evaluaciones', 'Valoraciones'], ['promociones', 'Promociones'],
];
const MODOS = ['a pie', 'bicicleta', 'transporte público', 'vehículo adaptado'];
const hoy = () => new Date().toISOString().slice(0, 10);

function Dato({ etiqueta, children }) {
  return <div><dt className="text-xs uppercase tracking-wide text-gray-500">{etiqueta}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

function Itinerario({ ruta }) {
  return (
    <ol className="space-y-2">
      {ruta.pasos.map((p) => (
        <li key={p.orden} className="flex gap-3 rounded border border-gray-200 px-3 py-2">
          <span className="w-6 text-right font-mono text-gray-500">{p.orden}.</span>
          <div className="text-sm">
            <p className="font-medium">{p.nombre} <span className="ml-1 rounded bg-gray-100 px-1.5 text-xs font-normal text-gray-700">{p.tipo}</span></p>
            {p.tipo === 'hito'
              ? <p className="text-gray-600">{p.parroquia_hito}, {p.municipio_hito} · {p.estado_operativo}{p.libre_acceso ? ' · libre acceso' : ''}</p>
              : <p className="text-gray-600">{p.modalidad} · Bs. {Number(p.tarifa_basica).toFixed(2)} · accesibilidad {p.nivel_accesibilidad}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

async function Agenda({ clave, sp }) {
  const fecha = sp.fecha || hoy();
  let filas = [];
  let error = null;
  try { filas = await agendaCultural(clave, fecha); } catch (e) { error = e instanceof ErrorApi ? e.message : 'No se pudo consultar la agenda'; }
  const eventos = filas.filter((f) => f.tipo === 'evento');
  const avisos = filas.filter((f) => f.tipo !== 'evento');
  return (
    <div className="space-y-4">
      <form className="flex items-end gap-2" method="get">
        <input type="hidden" name="pestana" value="agenda" />
        <label className="text-sm">Fecha<input type="date" name="fecha" defaultValue={fecha} className={`${estiloInput} mt-1 w-44`} /></label>
        <button className={estiloBotonSecundario}>Consultar</button>
      </form>
      <Aviso>{error}</Aviso>
      <section>
        <h3 className="mb-2 font-semibold">Eventos programados</h3>
        {eventos.length === 0 ? <p className="text-sm text-gray-500">No hay eventos en los hitos de esta ruta ese día.</p> : (
          <ul className="space-y-1 text-sm">{eventos.map((e, i) => (
            <li key={i} className="rounded border border-gray-200 px-3 py-2">
              <strong>Paso {e.orden} · {e.elemento}</strong>: {e.detalle}
              <span className="text-gray-600"> — {new Date(e.hora_inicio).toLocaleString('es-VE')} a {new Date(e.hora_fin).toLocaleString('es-VE')}</span>
            </li>))}</ul>
        )}
      </section>
      {avisos.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-amber-800">Advertencias para ese día</h3>
          <ul className="space-y-1 text-sm">{avisos.map((a, i) => (
            <li key={i} className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
              <strong>Paso {a.orden} · {a.elemento}</strong>: {a.tipo} ({a.detalle})
            </li>))}</ul>
        </section>
      )}
    </div>
  );
}

async function Servicios({ clave, sp }) {
  const modo = MODOS.includes(sp.modo) ? sp.modo : 'a pie';
  let filas = [];
  let error = null;
  try { filas = await serviciosEnRuta(clave, sp.categoria || null, modo); } catch (e) { error = e instanceof ErrorApi ? e.message : 'No se pudo consultar los servicios'; }
  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-2" method="get">
        <input type="hidden" name="pestana" value="servicios" />
        <label className="text-sm">Tipo de servicio<input name="categoria" defaultValue={sp.categoria ?? ''} placeholder="gastronomía, artesanía…" className={`${estiloInput} mt-1 w-52`} /></label>
        <label className="text-sm">Se desplaza
          <select name="modo" defaultValue={modo} className={`${estiloInput} mt-1 w-48`}>{MODOS.map((m) => <option key={m}>{m}</option>)}</select>
        </label>
        <button className={estiloBotonSecundario}>Buscar</button>
      </form>
      <Aviso>{error}</Aviso>
      <p className="text-xs text-gray-500">El tiempo suma los tramos de los pasos de la ruta, en orden, a una velocidad fija según el modo (estimación sin buscar el camino más corto).</p>
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-left"><tr><th className="px-3 py-2">Comercio</th><th className="px-3 py-2">Tipo</th><th className="px-3 py-2">Distancia desde el inicio</th><th className="px-3 py-2">Llegada estimada</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {filas.map((s) => (
            <tr key={s.rif}><td className="px-3 py-2">{s.razon_social} <span className="text-gray-500">({s.rif})</span></td><td className="px-3 py-2">{s.categoria_com}</td>
              <td className="px-3 py-2">{Number(s.metros_desde_inicio).toFixed(0)} m</td><td className="px-3 py-2">{Number(s.minutos_estimados)} min</td></tr>))}
          {filas.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-500">No hay servicios a lo largo de esta ruta</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

async function Paradas({ clave }) {
  let filas = [];
  let error = null;
  try { filas = await paradasEnRuta(clave); } catch (e) { error = e instanceof ErrorApi ? e.message : 'No se pudo consultar las paradas'; }
  return (
    <div className="space-y-3">
      <Aviso>{error}</Aviso>
      {filas.length === 0 && <p className="text-sm text-gray-500">Esta ruta no tiene paradas ni hitos con paradas cercanas.</p>}
      {filas.map((p) => (
        <article key={p.cod_terminal} className="rounded border border-gray-200 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{p.nombre} <span className="font-normal text-gray-500">({p.cod_terminal})</span></h3>
            <span className={`rounded px-2 py-0.5 text-xs font-medium ${p.vias_operativas ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {p.vias_operativas ? 'Vías operativas' : 'Vías con problemas'}
            </span>
          </div>
          <p className="text-gray-600">{p.modalidad} · Bs. {Number(p.tarifa_basica).toFixed(2)} · {String(p.hora_apertura).slice(0, 5)}–{String(p.hora_cierre).slice(0, 5)} · accesibilidad {p.nivel_accesibilidad} · {p.estado_disponibilidad}</p>
          <p className="text-gray-600">{p.origen}{p.orden ? ` (paso ${p.orden})` : ''}{p.equipamiento ? ` · Equipamiento: ${p.equipamiento}` : ''}</p>
          {p.motivo && <p className="mt-1 text-red-700">{p.motivo}</p>}
        </article>
      ))}
    </div>
  );
}

export default async function PaginaRuta({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const clave = rutaDeClave(id);
  if (!clave) notFound();
  const sesion = await leerSesion();
  let ruta;
  try { ruta = await obtenerRuta(clave); } catch (e) { if (e instanceof ErrorApi && e.estado === 404) notFound(); throw e; }
  const puedeGestionar = await puedeGestionarRuta(clave, sesion);
  const volverA = sesion && ['institucion', 'administrador'].includes(sesion.rol) ? '/rutas' : '/consultas/rutas-por-region';
  const pestana = PESTANAS.some(([p]) => p === sp.pestana) ? sp.pestana : 'itinerario';
  const base = `/rutas/${encodeURIComponent(claveDeRuta(clave))}`;

  return (
    <div className="space-y-5">
      <p className="text-sm"><Link href={volverA} className="text-blue-700 hover:underline">← {volverA === '/rutas' ? 'Rutas' : 'Explorar rutas'}</Link></p>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-seccion text-texto">{ruta.nombre_ruta} <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 align-middle text-xs font-normal text-gray-700">{ruta.tipo}</span></h2>
          <p className="text-sm text-gray-600">Origen: {ruta.nombre_municipio}, {ruta.nombre_estado}</p>
        </div>
        {puedeGestionar && (
          <div className="flex gap-2">
            <Link href={`${base}/editar`} className={estiloBoton}>Editar</Link>
            <BotonEliminarRuta ruta={ruta} destino={volverA} />
          </div>
        )}
      </header>
      <dl className="grid grid-cols-2 gap-4 rounded border border-gray-200 p-4 sm:grid-cols-4">
        <Dato etiqueta="Duración">{ruta.duracion_estimada} min</Dato>
        <Dato etiqueta="Mejor hora de inicio">{ruta.mejor_hora_inicio}</Dato>
        <Dato etiqueta="Dificultad">{ruta.nivel_dificultad} / 5</Dato>
        <Dato etiqueta="Pasos">{ruta.pasos.length}</Dato>
        <Dato etiqueta="Categorías">{ruta.categorias.join(', ') || '—'}</Dato>
        <Dato etiqueta="Calificación promedio">{ruta.calificacion_promedio ? `${ruta.calificacion_promedio} / 5 (${ruta.evaluaciones} reseñas)` : 'sin evaluaciones'}</Dato>
        <Dato etiqueta="Seguridad percibida">{ruta.seguridad_promedio ? `${ruta.seguridad_promedio} / 5` : '—'}</Dato>
        <Dato etiqueta="Guías adscritos">{ruta.guias.map((g) => `${g.nombres} ${g.apellidos}`).join(', ') || '—'}</Dato>
        {ruta.tipo === 'dinámica' && <Dato etiqueta="Creada por">{ruta.creador}</Dato>}
        {ruta.tipo === 'dinámica' && <Dato etiqueta="Transporte preferido">{ruta.preferencias.join(', ')}</Dato>}
      </dl>
      <AlertaSeguridadRuta clave={clave} />

      <nav role="tablist" className="flex flex-wrap gap-1 border-b border-gray-200">
        {PESTANAS.map(([p, titulo]) => (
          <Link key={p} href={`${base}?pestana=${p}`} role="tab" aria-selected={pestana === p}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${pestana === p ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>{titulo}</Link>
        ))}
      </nav>
      {pestana === 'itinerario' && <Itinerario ruta={ruta} />}
      {pestana === 'agenda' && <Agenda clave={clave} sp={sp} />}
      {pestana === 'servicios' && <Servicios clave={clave} sp={sp} />}
      {pestana === 'paradas' && <Paradas clave={clave} />}
      {pestana === 'evaluaciones' && <EvaluacionesRuta clave={clave} />}
      {pestana === 'promociones' && <PromocionesRuta clave={clave} rol={sesion?.rol} />}
    </div>
  );
}
