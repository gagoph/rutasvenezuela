'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-12 Hoja de ruta personalizada (REQ-REP-05).
// Rol interesado: el visitante, que se lleva (impresa o en PDF) todo lo que necesita para hacer la ruta:
// la secuencia de hitos y paradas de transbordo, cómo es cada parada (modalidad, tarifa, horario y
// accesibilidad), la dificultad, los guías de la ruta y sus credenciales con el código QR para canjearlas.
// Todo lo arma fn_hoja_de_ruta (07, paso 12). La ruta elegida queda en la URL: ?ruta=estado|municipio|nombre.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import Aviso from '@/components/ui/Aviso';
import BotonImprimir from '@/components/ui/BotonImprimir';
import { Campo, estiloInput } from '@/components/ui/Formulario';
import { ChipEstado } from '@/components/ui/ChipEstado';
import { IndicadorDificultad } from '@/components/ui/dominio/IndicadorDificultad';
import { RecuadroDatosSalida } from '@/components/ui/reportes/RecuadroDatosSalida';
import { useParametro } from '@/lib/useParametro';
import { conParametros } from '@/lib/cliente';
import { claveDeRuta } from '@/modulos/rutas/clave';
import { bolivares, duracion, fechaCorta, mayuscula } from './formato';

const DATOS_SALIDA = [
  { campo: 'Visitante', definicion: 'Nombres y apellidos, documento, país de origen, idioma nativo, teléfono de emergencia, grupo sanguíneo y necesidades de accesibilidad.' },
  { campo: 'Ruta', definicion: 'Nombre, tipo (fija o dinámica), origen (municipio y estado), duración estimada, mejor hora de inicio, categorías y, si es dinámica, las preferencias de transporte.' },
  { campo: 'Nivel de dificultad', definicion: 'Dificultad de la ruta, de 1 (fácil) a 5 (muy exigente).' },
  { campo: 'Secuencia de la ruta', definicion: 'Pasos 1..N en orden. Cada paso es un hito o una parada de transbordo.' },
  { campo: 'Hito', definicion: 'Nombre, parroquia, estado operativo, si es de libre acceso o requiere credencial, e incidencias abiertas (preliminares o activas).' },
  { campo: 'Parada de transbordo', definicion: 'Nombre, modalidad, tarifa básica, horario, nivel de accesibilidad (nula, parcial o total) y disponibilidad.' },
  { campo: 'Guías adscritos a la ruta', definicion: 'Guías que trabajan en la ruta, con los idiomas que hablan.' },
  { campo: 'Guía de tu experiencia', definicion: 'Guía que dirige la experiencia que el visitante compró sobre esta ruta (si compró alguna).' },
  { campo: 'Credenciales emitidas para esta ruta', definicion: 'Credenciales no canceladas del visitante que reservan un hito de la ruta o una experiencia que transcurre en ella: código de verificación con su QR, lo reservado, fecha y hora programada, beneficiarios, monto abonado, validador y estado.' },
];

const ACCESIBILIDAD = { nula: 'Sin accesibilidad', parcial: 'Accesibilidad parcial', total: 'Accesibilidad total' };
const COLOR_ACCESIBILIDAD = { nula: 'cancelado', parcial: 'emitido', total: 'disponible' };

function Bloque({ titulo, children }) {
  return (
    <section className="break-inside-avoid">
      <h3 className="mb-2 border-b border-gray-300 pb-1 text-sm font-semibold uppercase tracking-wide text-gray-700">{titulo}</h3>
      {children}
    </section>
  );
}

function Dato({ etiqueta, children }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{etiqueta}</dt>
      <dd className="text-sm text-gray-900">{children}</dd>
    </div>
  );
}

function Paso({ p }) {
  if (p.tipo === 'hito') {
    return (
      <li className="flex gap-3 border-b border-gray-100 py-2 last:border-b-0">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-green-700 text-xs font-semibold text-white">{p.orden}</span>
        <div className="flex-1">
          <p className="font-medium text-gray-900">{p.nombre} <span className="text-xs font-normal text-gray-500">· Hito · Parroquia {p.nombre_parroquia}</span></p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <ChipEstado estado={p.estado_operativo} />
            <span className="text-gray-600">{p.libre_acceso ? 'Libre acceso' : 'Requiere credencial'}</span>
            {p.incidencias_abiertas > 0 && (
              <span className="rounded bg-red-50 px-2 py-0.5 font-medium text-red-800">
                {p.incidencias_abiertas} {p.incidencias_abiertas === 1 ? 'incidencia abierta' : 'incidencias abiertas'}
              </span>)}
          </div>
        </div>
      </li>
    );
  }
  return (
    <li className="flex gap-3 border-b border-gray-100 py-2 last:border-b-0">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-sky-700 text-xs font-semibold text-sky-800">{p.orden}</span>
      <div className="flex-1">
        <p className="font-medium text-gray-900">{p.nombre} <span className="text-xs font-normal text-gray-500">· Parada de transbordo · {p.cod_terminal}</span></p>
        <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
          <div><dt className="inline text-gray-500">Modalidad: </dt><dd className="inline">{mayuscula(p.modalidad)}</dd></div>
          <div><dt className="inline text-gray-500">Tarifa: </dt><dd className="inline">{bolivares(p.tarifa_basica)}</dd></div>
          <div><dt className="inline text-gray-500">Horario: </dt><dd className="inline">{p.horario}</dd></div>
          <div><ChipEstado estado={COLOR_ACCESIBILIDAD[p.nivel_accesibilidad]}>{ACCESIBILIDAD[p.nivel_accesibilidad]}</ChipEstado></div>
        </dl>
        {p.estado_disponibilidad !== 'activa' && (
          <p className="mt-1 text-xs font-medium text-amber-800">Parada {p.estado_disponibilidad}: busque una alternativa.</p>)}
      </div>
    </li>
  );
}

function Credencial({ c }) {
  return (
    <div className="flex break-inside-avoid gap-3 rounded border border-gray-300 p-3">
      <QRCodeSVG value={c.cod_verificacion} size={84} level="M" className="shrink-0" />
      <div className="min-w-0 flex-1 text-xs">
        <p className="font-mono text-sm font-semibold text-gray-900">{c.cod_verificacion}</p>
        <p className="mt-0.5 text-gray-900">{c.reserva} <span className="text-gray-500">({c.tipo === 'hito' ? 'hito' : 'experiencia'})</span></p>
        <p className="text-gray-600">{fechaCorta(c.fecha_hora_programada)} · {c.cantidad_beneficiarios} {c.cantidad_beneficiarios === 1 ? 'beneficiario' : 'beneficiarios'}</p>
        <p className="text-gray-600">{bolivares(c.monto_abonado)} · Valida: {c.validador}</p>
        <ChipEstado estado={c.estado} className="mt-1" />
      </div>
    </div>
  );
}

function Hoja({ h }) {
  const v = h.visitante;
  const r = h.ruta;
  return (
    <article aria-label="Hoja de ruta personalizada"
      className="mx-auto max-w-[794px] space-y-6 border border-gray-300 bg-white px-10 py-8 shadow-sm print:max-w-none print:border-0 print:px-0 print:shadow-none">
      <header className="flex items-start justify-between gap-4 border-b-2 border-green-800 pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-green-800">RutasVenezuela · Hoja de ruta personalizada</p>
          <h2 className="mt-1 text-2xl font-semibold text-gray-900">{r.nombre_ruta}</h2>
          <p className="text-sm text-gray-600">Ruta {r.tipo} · Origen: {r.nombre_municipio}, {r.nombre_estado}</p>
        </div>
        <p className="text-right text-xs text-gray-500">Emitida el<br />{fechaCorta(h.emitida)}</p>
      </header>

      <Bloque titulo="Visitante">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
          <Dato etiqueta="Nombre">{v.nombres} {v.apellidos}</Dato>
          <Dato etiqueta="Documento">{mayuscula(v.tipo_documento)} {v.num_documento}</Dato>
          <Dato etiqueta="País de origen">{v.pais_origen}</Dato>
          <Dato etiqueta="Idioma nativo">{mayuscula(v.idioma)}</Dato>
          <Dato etiqueta="Teléfono de emergencia">{v.telefono_em}</Dato>
          <Dato etiqueta="Grupo sanguíneo">{v.grupo_sang}</Dato>
          <div className="col-span-2 sm:col-span-3">
            <Dato etiqueta="Necesidades de accesibilidad">
              {v.accesibilidad.length
                ? v.accesibilidad.map((a) => `${a.tipo}: ${a.especificacion}`).join(' · ')
                : 'Ninguna registrada'}
            </Dato>
          </div>
        </dl>
      </Bloque>

      <Bloque titulo="Ruta">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
          <Dato etiqueta="Duración estimada">{duracion(r.duracion_estimada)}</Dato>
          <Dato etiqueta="Mejor hora de inicio">{r.mejor_hora_inicio}</Dato>
          <Dato etiqueta="Nivel de dificultad"><IndicadorDificultad nivel={r.nivel_dificultad} /></Dato>
          <Dato etiqueta="Categorías">{mayuscula(r.categorias.join(', ')) || '—'}</Dato>
          {r.tipo === 'dinámica' && <Dato etiqueta="Preferencias de transporte">{r.preferencias.join(', ') || '—'}</Dato>}
        </dl>
      </Bloque>

      <Bloque titulo={`Secuencia de la ruta (${h.pasos.length} pasos)`}>
        {h.pasos.length === 0 ? <p className="text-sm text-gray-500">La ruta todavía no tiene pasos.</p> : (
          <ol>{h.pasos.map((p) => <Paso key={p.orden} p={p} />)}</ol>
        )}
      </Bloque>

      <Bloque titulo="Guías adscritos a la ruta">
        {h.guias_adscritos.length === 0 ? <p className="text-sm text-gray-500">Esta ruta no tiene guías adscritos.</p> : (
          <ul className="space-y-1 text-sm">
            {h.guias_adscritos.map((g) => (
              <li key={`${g.nombres} ${g.apellidos}`}>{g.nombres} {g.apellidos}
                {g.idiomas && <span className="text-gray-500"> · {g.idiomas}</span>}</li>
            ))}
          </ul>
        )}
        {h.guias_experiencia.map((g) => (
          <p key={`${g.experiencia}|${g.nombres}`} className="mt-2 rounded bg-green-50 px-3 py-1.5 text-sm text-green-900">
            <strong>Guía de tu experiencia:</strong> {g.nombres} {g.apellidos} <span className="text-green-800">({g.experiencia})</span>
          </p>
        ))}
      </Bloque>

      <Bloque titulo={`Credenciales emitidas para esta ruta (${h.credenciales.length})`}>
        {h.credenciales.length === 0 ? (
          <p className="text-sm text-gray-500">No tienes credenciales para los hitos de esta ruta ni para experiencias que transcurren en ella.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">{h.credenciales.map((c) => <Credencial key={c.cod_verificacion} c={c} />)}</div>
        )}
        <p className="mt-2 text-xs text-gray-500">Presenta el código QR al validador (comercio o guía) en la fecha y hora programada. No se muestran las credenciales canceladas.</p>
      </Bloque>
    </article>
  );
}

export default function HojaDeRuta() {
  const [ruta, setRuta] = useParametro('ruta', '');
  // La respuesta guarda de qué ruta es: mientras no coincida con la elegida, está cargando.
  const [estado, setEstado] = useState({ clave: null, datos: null, error: null });
  const cargando = estado.clave !== ruta;
  // Las rutas del selector se conservan aunque la última petición falle (por ejemplo, una ruta que no existe)
  const [rutas, setRutas] = useState([]);

  useEffect(() => {
    const control = new AbortController();
    fetch(conParametros('/api/reportes/hoja-de-ruta', { ruta }), { signal: control.signal })
      .then(async (r) => {
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.error || 'No se pudo cargar la hoja de ruta');
        setRutas(datos.rutas);
        setEstado({ clave: ruta, datos, error: null });
      })
      .catch((e) => { if (e.name !== 'AbortError') setEstado({ clave: ruta, datos: null, error: e.message }); });
    return () => control.abort();
  }, [ruta]);

  const hoja = estado.datos?.hoja;
  const elegida = hoja ? claveDeRuta(hoja.ruta) : ruta;
  const conActividad = rutas.filter((r) => r.con_actividad);
  const otras = rutas.filter((r) => !r.con_actividad);
  const opcion = (r) => (
    <option key={claveDeRuta(r)} value={claveDeRuta(r)}>
      {r.nombre_ruta} — {r.nombre_municipio}, {r.nombre_estado}{r.tipo === 'dinámica' ? ' (tu ruta dinámica)' : ''}
    </option>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <Campo etiqueta="Ruta" ayuda="Rutas fijas y tus rutas dinámicas">
          <select className={`${estiloInput} min-w-80`} value={elegida} onChange={(e) => setRuta(e.target.value || null)}>
            <option value="">Seleccione…</option>
            {conActividad.length > 0 && <optgroup label="Rutas que recorriste o reservaste">{conActividad.map(opcion)}</optgroup>}
            {otras.length > 0 && <optgroup label="Otras rutas">{otras.map(opcion)}</optgroup>}
          </select>
        </Campo>
        <div className="flex items-center gap-3">
          {hoja && (
            <Link href={`/rutas/${encodeURIComponent(elegida)}`} className="text-sm text-green-800 underline">Ver detalle de la ruta</Link>)}
          <BotonImprimir />
        </div>
      </div>

      {cargando && <p className="text-sm text-gray-500">Cargando…</p>}
      {!cargando && estado.error && <Aviso>{estado.error}</Aviso>}
      {!cargando && estado.datos && !hoja && (
        <Aviso tipo="info">Elige una ruta para ver tu hoja de ruta. Todavía no has recorrido ninguna ruta ni tienes credenciales para alguna.</Aviso>)}
      {!cargando && hoja && <Hoja h={hoja} />}
      {!cargando && hoja && <div className="print:hidden"><RecuadroDatosSalida campos={DATOS_SALIDA} /></div>}
    </div>
  );
}
