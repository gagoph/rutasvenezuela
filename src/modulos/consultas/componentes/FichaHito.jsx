'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-03 Ficha integral de hito (Consulta 1 / REQ-CON-01). Arriba se elige el hito en cascada
// Estado › Municipio › Parroquia › Hito (queda en la URL: ?hito=estado|municipio|parroquia|hito,
// así la ficha se puede enlazar desde otras pantallas). Abajo, la ficha que arma fn_ficha_hito (07, paso 9):
// datos y ubicación, horario o "Libre acceso" (nunca ambos), próximos eventos, paradas cercanas,
// accesos a la red de vías, incidencias abiertas, rutas que incluyen el hito (fijas y dinámicas,
// con el número de paso) y evaluaciones verificadas.
// Botones: "Registrar visita" (visitante), "Reportar incidencia" (visitante, guía, institución) y
// "Comprar credencial" (visitante, solo si el hito no es de libre acceso).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { ChipEstado } from '@/components/ui/ChipEstado';
import { CalificacionEstrellas } from '@/components/ui/dominio/CalificacionEstrellas';
import { IndiceSeguridad } from '@/components/ui/dominio/IndiceSeguridad';
import { Campo, estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { useParametro } from '@/lib/useParametro';
import { conParametros } from '@/lib/cliente';
import { coordenada, elevacion } from '@/lib/formato';
import { claveDeRuta } from '@/modulos/rutas/clave';
import { ESTADO_INCIDENCIA, SEVERIDAD, claveHito, decimal, fechaCorta, partesHito } from './formato';

const unicos = (lista) => [...new Set(lista)];

// ---------------------------------------------------------------------
// Selector en cascada
// ---------------------------------------------------------------------
function SelectorHito({ clave, onElegir }) {
  const hitos = useOpciones('hitos_todos');
  const elegido = partesHito(clave);
  const [sel, setSel] = useState({
    estado: elegido?.nombre_estado ?? '',
    municipio: elegido?.nombre_municipio ?? '',
    parroquia: elegido?.nombre_parroquia ?? '',
  });

  const estados = unicos(hitos.map((h) => h.nombre_estado));
  const municipios = unicos(hitos.filter((h) => h.nombre_estado === sel.estado).map((h) => h.nombre_municipio));
  const parroquias = unicos(hitos.filter((h) => h.nombre_estado === sel.estado && h.nombre_municipio === sel.municipio)
    .map((h) => h.nombre_parroquia));
  const delLugar = hitos.filter((h) => h.nombre_estado === sel.estado && h.nombre_municipio === sel.municipio
    && h.nombre_parroquia === sel.parroquia);

  const cambiar = (nivel) => (e) => {
    const v = e.target.value;
    if (nivel === 'estado') setSel({ estado: v, municipio: '', parroquia: '' });
    if (nivel === 'municipio') setSel((s) => ({ ...s, municipio: v, parroquia: '' }));
    if (nivel === 'parroquia') setSel((s) => ({ ...s, parroquia: v }));
    onElegir(null);
  };

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Campo etiqueta="Estado">
          <select className={estiloInput} value={sel.estado} onChange={cambiar('estado')}>
            <option value="">Seleccione…</option>
            {estados.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Municipio">
          <select className={estiloInput} value={sel.municipio} onChange={cambiar('municipio')} disabled={!sel.estado}>
            <option value="">Seleccione…</option>
            {municipios.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Parroquia">
          <select className={estiloInput} value={sel.parroquia} onChange={cambiar('parroquia')} disabled={!sel.municipio}>
            <option value="">Seleccione…</option>
            {parroquias.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Hito" ayuda="El nombre solo es único dentro de su parroquia">
          <select className={estiloInput} value={elegido ? clave : ''} disabled={!sel.parroquia}
            onChange={(e) => onElegir(e.target.value || null)}>
            <option value="">Seleccione…</option>
            {delLugar.map((h) => <option key={claveHito(h)} value={claveHito(h)}>{h.nombre_hito}</option>)}
          </select>
        </Campo>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------
// Piezas de la ficha
// ---------------------------------------------------------------------
function Seccion({ titulo, conteo, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-gray-200 bg-white p-4 ${className}`}>
      <h2 className="mb-3 text-base font-semibold text-gray-900">
        {titulo}
        {conteo !== undefined && <span className="ml-2 rounded-full bg-gray-100 px-2 text-xs font-medium text-gray-600">{conteo}</span>}
      </h2>
      {children}
    </section>
  );
}

const Vacio = ({ children }) => <p className="text-sm text-gray-500">{children}</p>;

// El paso 1 es el origen y el último el destino; en un circuito el hito es ambos
function papel(r) {
  const origen = r.pasos[0] === 1;
  const destino = r.pasos.at(-1) === r.total_pasos;
  if (origen && destino) return ' (origen y destino: circuito)';
  if (origen) return ' (origen)';
  return destino ? ' (destino)' : '';
}

function ListaRutas({ titulo, rutas }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-gray-700">{titulo} ({rutas.length})</h3>
      {rutas.length === 0 ? <Vacio>Ninguna.</Vacio> : (
        <ul className="space-y-2">
          {rutas.map((r) => (
            <li key={claveDeRuta(r)} className="rounded border border-gray-200 px-3 py-2 text-sm">
              <Link href={`/rutas/${encodeURIComponent(claveDeRuta(r))}`} className="font-medium text-blue-700 hover:underline">
                {r.nombre_ruta}
              </Link>
              <span className="block text-xs text-gray-500">
                Origen: {r.nombre_municipio}, {r.nombre_estado} · {r.pasos.length > 1 ? 'pasos' : 'paso'}{' '}
                {r.pasos.join(' y ')} de {r.total_pasos}
                {papel(r)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Evaluaciones({ ev }) {
  if (!ev.total) return <Vacio>Este hito todavía no tiene evaluaciones de visitantes.</Vacio>;
  const maximo = Math.max(...ev.distribucion, 1);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div className="space-y-1 text-sm">
          <p className="flex items-center gap-2"><CalificacionEstrellas valor={ev.calificacion} mostrarValor /> calificación</p>
          <p className="flex items-center gap-2"><IndiceSeguridad valor={ev.seguridad} mostrarValor /> seguridad percibida</p>
          <p className="text-xs text-gray-500">{ev.total} {ev.total === 1 ? 'evaluación verificada' : 'evaluaciones verificadas'} (de visitas registradas)</p>
        </div>
        <ul className="space-y-1" aria-label="Distribución de calificaciones">
          {[5, 4, 3, 2, 1].map((n) => (
            <li key={n} className="flex items-center gap-2 text-xs text-gray-600">
              <span className="w-6 text-right">{n} ★</span>
              <span className="h-2 flex-1 rounded bg-gray-100">
                <span className="block h-2 rounded bg-amber-400" style={{ width: `${(ev.distribucion[n - 1] / maximo) * 100}%` }} />
              </span>
              <span className="w-4 tabular-nums">{ev.distribucion[n - 1]}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="divide-y divide-gray-100">
        {ev.resenas.map((r) => (
          <li key={r.cod_resena} className="py-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium text-gray-900">{r.visitante}</span>
              <CalificacionEstrellas valor={r.calificacion} tamano={14} />
              <IndiceSeguridad valor={r.indice_seguridad} tamano={14} />
              <span className="text-xs text-gray-500">{fechaCorta(r.fecha_emision)}</span>
              <span className="rounded bg-green-50 px-1.5 text-xs text-green-700">Visita registrada</span>
            </div>
            <p className="mt-1 text-gray-800">{r.opinion}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Ficha({ f, rol }) {
  const clave = encodeURIComponent(claveHito(f));
  const fijas = f.rutas.filter((r) => r.tipo === 'fija');
  const dinamicas = f.rutas.filter((r) => r.tipo === 'dinámica');
  const puedeReportar = ['visitante', 'guia', 'institucion'].includes(rol);

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500">{f.nombre_estado} › {f.nombre_municipio} › {f.nombre_parroquia}</p>
            <h2 className="text-xl font-semibold text-gray-900">{f.nombre_hito}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <ChipEstado estado={f.estado_operativo}>{f.estado_operativo}</ChipEstado>
              {f.libre_acceso && <ChipEstado estado="activa">Libre acceso</ChipEstado>}
              {f.categorias.map((c) => (
                <span key={c} className="rounded-full border border-gray-300 px-2 py-0.5 text-xs text-gray-700">{c}</span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {rol === 'visitante' && (
              <Link href={`/recorridos?tab=visitas&hito=${clave}`} className={estiloBoton}>Registrar visita</Link>
            )}
            {puedeReportar && (
              <Link href={`/incidencias/reportar?hito=${clave}`} className={estiloBotonSecundario}>Reportar incidencia</Link>
            )}
            {rol === 'visitante' && !f.libre_acceso && (
              <Link href={`/credenciales/comprar?hito=${clave}`} className={estiloBotonSecundario}>Comprar credencial</Link>
            )}
          </div>
        </div>
      </section>

      {f.incidencias.length > 0 && (
        <Aviso>
          <span className="font-medium">
            {f.incidencias.length === 1 ? 'Hay 1 incidencia abierta' : `Hay ${f.incidencias.length} incidencias abiertas`} en este hito:
          </span>
          <ul className="mt-1 list-disc pl-5">
            {f.incidencias.map((i) => (
              <li key={i.num_reporte}>
                {ESTADO_INCIDENCIA[i.estado]}, severidad {SEVERIDAD[i.severidad].toLowerCase()}: {i.narrativa}{' '}
                <span className="whitespace-nowrap">(detectada el {fechaCorta(i.fecha_deteccion)}; resolución estimada {fechaCorta(i.fecha_estimada_resolucion)})</span>
              </li>
            ))}
          </ul>
        </Aviso>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Seccion titulo="Ubicación">
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-gray-500">Latitud</dt><dd className="tabular-nums">{coordenada(f.latitud, 6)}</dd>
            <dt className="text-gray-500">Longitud</dt><dd className="tabular-nums">{coordenada(f.longitud, 6)}</dd>
            <dt className="text-gray-500">Elevación</dt><dd>{elevacion(f.elevacion)}</dd>
            <dt className="text-gray-500">Altura en la estructura</dt>
            <dd>{f.altura_en_estructura === null ? 'No aplica' : `${decimal(f.altura_en_estructura, 1)} m`}</dd>
          </dl>
        </Seccion>

        <Seccion titulo="Horario de visita">
          {f.libre_acceso ? (
            <p className="text-sm text-gray-800">
              <ChipEstado estado="activa">Libre acceso</ChipEstado>{' '}
              <span className="text-gray-500">Sin horario: se puede visitar en cualquier momento y no requiere credencial.</span>
            </p>
          ) : (
            <ul className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
              {f.horario.map((h) => (
                <li key={`${h.dia_semana}${h.hora_apertura}`} className="contents">
                  <span className="capitalize text-gray-500">{h.dia_semana}</span>
                  <span className="tabular-nums">{h.hora_apertura} – {h.hora_cierre}</span>
                </li>
              ))}
              <li className="col-span-2 text-xs text-gray-500">Los días que no aparecen, el hito está cerrado.</li>
            </ul>
          )}
        </Seccion>

        <Seccion titulo="Próximos eventos" conteo={f.eventos.length}>
          {f.eventos.length === 0 ? <Vacio>No hay eventos programados.</Vacio> : (
            <ul className="space-y-3">
              {f.eventos.map((e) => (
                <li key={`${e.nombre_evento}${e.inicio}`} className="text-sm">
                  <p className="font-medium text-gray-900">
                    {e.nombre_evento} {e.en_curso && <ChipEstado estado="activa">En curso</ChipEstado>}
                  </p>
                  <p className="text-xs text-gray-500">{fechaCorta(e.inicio)} → {fechaCorta(e.fin)}</p>
                  {e.descripcion && <p className="text-gray-700">{e.descripcion}</p>}
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo="Paradas de transporte cercanas" conteo={f.paradas.length}>
          {f.paradas.length === 0 ? <Vacio>No hay paradas registradas cerca de este hito.</Vacio> : (
            <ul className="space-y-2">
              {f.paradas.map((p) => (
                <li key={p.cod_terminal} className="text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{p.nombre}</span>
                    <span className="text-xs text-gray-500">{p.cod_terminal}</span>
                    <ChipEstado estado={p.estado_disponibilidad} />
                  </p>
                  <p className="text-xs text-gray-500">
                    {p.modalidad} · tarifa {decimal(p.tarifa_basica, 2)} Bs. · {p.horario} · accesibilidad {p.nivel_accesibilidad}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo="Accesos a la red de vías" conteo={f.accesos.length}>
          {f.accesos.length === 0 ? <Vacio>Sin accesos registrados.</Vacio> : (
            <ul className="space-y-1 text-sm">
              {f.accesos.map((a) => (
                <li key={`${a.cod_via}-${a.num_tramo}`} className="flex flex-wrap items-center gap-2">
                  <span>{a.nombre_via}, tramo {a.num_tramo}</span>
                  <span className="text-xs text-gray-500">a {decimal(a.distancia_inicio, 0)} m del inicio del tramo</span>
                  <ChipEstado estado={a.estado_tramo} />
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo="Rutas que incluyen este hito" conteo={f.rutas.length}>
          <div className="grid gap-4 sm:grid-cols-2">
            <ListaRutas titulo="Fijas" rutas={fijas} />
            <ListaRutas titulo="Dinámicas" rutas={dinamicas} />
          </div>
        </Seccion>

        <Seccion titulo="Evaluaciones" conteo={f.evaluaciones.total} className="lg:col-span-2">
          <Evaluaciones ev={f.evaluaciones} />
        </Seccion>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// Pantalla
// ---------------------------------------------------------------------
export default function FichaHito({ rol }) {
  const [clave, setClave] = useParametro('hito', '');
  const partes = useMemo(() => partesHito(clave), [clave]);
  // La respuesta guarda de qué hito es: mientras no coincida con el elegido, está cargando.
  const [estado, setEstado] = useState({ clave: null, ficha: null, error: null });
  const cargando = partes && estado.clave !== clave;

  useEffect(() => {
    if (!partes) return undefined;
    const control = new AbortController();
    const url = conParametros('/api/consultas/ficha-hito', {
      estado: partes.nombre_estado, municipio: partes.nombre_municipio,
      parroquia: partes.nombre_parroquia, hito: partes.nombre_hito,
    });
    fetch(url, { signal: control.signal })
      .then(async (r) => {
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.error || 'No se pudo cargar la ficha');
        setEstado({ clave, ficha: datos, error: null });
      })
      .catch((e) => { if (e.name !== 'AbortError') setEstado({ clave, ficha: null, error: e.message }); });
    return () => control.abort();
  }, [partes, clave]);

  return (
    <div className="space-y-5">
      <SelectorHito clave={clave} onElegir={(c) => setClave(c)} />
      {!partes && <Aviso tipo="info">Elige el estado, el municipio, la parroquia y el hito para ver su ficha.</Aviso>}
      {cargando && <p className="text-sm text-gray-500">Cargando…</p>}
      {partes && !cargando && estado.error && <Aviso>{estado.error}</Aviso>}
      {partes && !cargando && estado.ficha && <Ficha f={estado.ficha} rol={rol} />}
    </div>
  );
}
