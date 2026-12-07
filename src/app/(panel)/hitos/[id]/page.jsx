'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — I-04 Formulario integral de hito (CRUD-03, CRUD-04, CRUD-05)
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import {
  Campo,
  Casillas,
  estiloBoton,
  estiloBotonPeligro,
  estiloBotonSecundario,
  estiloInput,
} from '@/components/ui/Formulario';
import FormAnclaje from '@/modulos/realidad-aumentada/componentes/FormAnclaje';
import { codificarClave } from '@/modulos/territorio/clave';
import { fechaHora } from '@/lib/formato';
import { llamar, conParametros } from '@/lib/cliente';

const ESTADOS_OPERATIVOS = [
  'disponible',
  'en restauración',
  'clausurado temporalmente',
  'cerrado permanentemente',
];

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const FORM_VACIO = {
  nombre_estado: '',
  nombre_municipio: '',
  nombre_parroquia: '',
  nombre_hito: '',
  estado_operativo: 'disponible',
  libre_acceso: false,
  latitud: '',
  longitud: '',
  elevacion: '',
  altura_en_estructura: '',
  categorias: [],
  horarios: [{ dia_semana: 'lunes', hora_apertura: '09:00', hora_cierre: '17:00' }],
  accesos: [],
};

export default function PaginaFormularioHito() {
  const { id } = useParams();
  const router = useRouter();
  const esNuevo = id === 'nuevo';

  const [pestana, setPestana] = useState('datos');
  const [opciones, setOpciones] = useState({ estados: [], municipios: [], parroquias: [], categorias: [], tramos: [] });
  const [form, setForm] = useState(FORM_VACIO);
  const [claveActual, setClaveActual] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [anclajes, setAnclajes] = useState([]);
  const [paradas, setParadas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const [modalEvento, setModalEvento] = useState(null);
  const [modalAnclaje, setModalAnclaje] = useState(null);

  const cargarTodo = useCallback(async () => {
    setCargando(true);
    setError(null);
    const resOpc = await llamar('/api/hitos/opciones');
    if (resOpc.ok) setOpciones(resOpc.datos);

    if (esNuevo) {
      setForm(FORM_VACIO);
      setClaveActual(null);
      setEventos([]);
      setAnclajes([]);
      setParadas([]);
      setCargando(false);
      return;
    }

    const resHito = await llamar(`/api/hitos/${encodeURIComponent(id)}`);
    if (!resHito.ok) {
      setError(resHito.error);
      setCargando(false);
      return;
    }

    const h = resHito.datos;
    setClaveActual(codificarClave([h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito]));
    setForm({
      nombre_estado: h.nombre_estado,
      nombre_municipio: h.nombre_municipio,
      nombre_parroquia: h.nombre_parroquia,
      nombre_hito: h.nombre_hito,
      estado_operativo: h.estado_operativo,
      libre_acceso: Boolean(h.libre_acceso),
      latitud: h.latitud ?? '',
      longitud: h.longitud ?? '',
      elevacion: h.elevacion ?? '',
      altura_en_estructura: h.altura_en_estructura ?? '',
      categorias: h.categorias ?? [],
      horarios: h.horarios?.length ? h.horarios : [],
      accesos: (h.accesos ?? []).map((a) => ({
        tramoKey: `${a.cod_via}-${a.num_tramo}`,
        cod_via: a.cod_via,
        num_tramo: a.num_tramo,
        distancia_inicio: a.distancia_inicio,
      })),
    });
    setEventos(h.eventos ?? []);
    setAnclajes(h.anclajes ?? []);
    setParadas(h.paradas_cercanas ?? []);
    setCargando(false);
  }, [esNuevo, id]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const municipiosFiltrados = opciones.municipios.filter((m) => m.nombre_estado === form.nombre_estado);
  const parroquiasFiltradas = opciones.parroquias.filter(
    (p) => p.nombre_estado === form.nombre_estado && p.nombre_municipio === form.nombre_municipio,
  );

  async function guardarHito(e) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    setEnviando(true);

    const payload = {
      ...form,
      altura_en_estructura: form.altura_en_estructura === '' ? null : form.altura_en_estructura,
      horarios: form.libre_acceso ? [] : form.horarios,
      accesos: form.accesos
        .filter((a) => a.cod_via && a.num_tramo)
        .map((a) => ({
          cod_via: Number(a.cod_via),
          num_tramo: Number(a.num_tramo),
          distancia_inicio: Number(a.distancia_inicio || 0),
        })),
    };

    const url = esNuevo ? '/api/hitos' : `/api/hitos/${claveActual}`;
    const r = await llamar(url, esNuevo ? 'POST' : 'PUT', payload);
    setEnviando(false);
    if (!r.ok) return setError(r.error);

    const h = r.datos;
    const nuevaClave = codificarClave([h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito]);
    setMensaje(esNuevo ? 'Hito creado correctamente' : 'Hito actualizado correctamente');
    if (esNuevo || nuevaClave !== id) {
      router.replace(`/hitos/${nuevaClave}`);
    } else {
      cargarTodo();
    }
  }

  async function guardarEvento(e) {
    e.preventDefault();
    setModalEvento((m) => ({ ...m, enviando: true, error: null }));
    const esEd = modalEvento.tipo === 'editar';
    const r = await llamar(`/api/hitos/${claveActual}/eventos`, esEd ? 'PUT' : 'POST', {
      nombre_evento_actual: modalEvento.nombre_evento_actual,
      fecha_hora_inicio_actual: modalEvento.fecha_hora_inicio_actual,
      nombre_evento: modalEvento.nombre_evento,
      fecha_hora_inicio: modalEvento.fecha_hora_inicio,
      fecha_hora_fin: modalEvento.fecha_hora_fin,
      descripcion: modalEvento.descripcion,
    });
    if (!r.ok) return setModalEvento((m) => ({ ...m, enviando: false, error: r.error }));
    setModalEvento(null);
    setMensaje(esEd ? 'Evento actualizado' : 'Evento registrado');
    cargarTodo();
  }

  async function eliminarEvento(ev) {
    setError(null);
    const url = conParametros(`/api/hitos/${claveActual}/eventos`, {
      nombre_evento: ev.nombre_evento,
      fecha_hora_inicio: ev.fecha_hora_inicio,
    });
    const r = await llamar(url, 'DELETE');
    if (!r.ok) return setError(r.error);
    setMensaje(`Evento "${ev.nombre_evento}" eliminado`);
    cargarTodo();
  }

  async function eliminarAnclaje(a) {
    setError(null);
    const key = codificarClave([
      form.nombre_estado,
      form.nombre_municipio,
      form.nombre_parroquia,
      form.nombre_hito,
      a.num_anclaje,
    ]);
    const r = await llamar(`/api/anclajes/${key}`, 'DELETE');
    if (!r.ok) return setError(r.error);
    setMensaje(`Punto de anclaje #${a.num_anclaje} eliminado`);
    cargarTodo();
  }

  if (cargando) return <p className="text-sm text-gray-500">Cargando hito…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-gray-600">
            {esNuevo
              ? 'Complete los datos del nuevo hito, sus categorías y horarios (REQ-CRUD-03).'
              : `${form.nombre_hito} — ${form.nombre_parroquia}, ${form.nombre_municipio} (${form.nombre_estado})`}
          </p>
        </div>
        <Link href="/hitos" className={estiloBotonSecundario}>
          ← Volver al listado de hitos
        </Link>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>

      {/* Pestañas del hito */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {[
          { id: 'datos', label: '1. Datos, horarios y accesos' },
          { id: 'eventos', label: `2. Eventos culturales (${eventos.length})` },
          { id: 'anclajes', label: `3. Puntos de anclaje RA (${anclajes.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPestana(tab.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              pestana === tab.id
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* PESTAÑA 1: DATOS, HORARIOS Y ACCESOS */}
      {pestana === 'datos' && (
        <form onSubmit={guardarHito} className="space-y-5 rounded-lg border border-gray-200 bg-white p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Campo etiqueta="Estado *">
              <select
                required
                className={estiloInput}
                value={form.nombre_estado}
                onChange={(e) =>
                  setForm({ ...form, nombre_estado: e.target.value, nombre_municipio: '', nombre_parroquia: '' })
                }
              >
                <option value="">Seleccione…</option>
                {opciones.estados.map((est) => (
                  <option key={est} value={est}>{est}</option>
                ))}
              </select>
            </Campo>

            <Campo etiqueta="Municipio *">
              <select
                required
                disabled={!form.nombre_estado}
                className={estiloInput}
                value={form.nombre_municipio}
                onChange={(e) => setForm({ ...form, nombre_municipio: e.target.value, nombre_parroquia: '' })}
              >
                <option value="">Seleccione…</option>
                {municipiosFiltrados.map((m) => (
                  <option key={m.nombre_municipio} value={m.nombre_municipio}>{m.nombre_municipio}</option>
                ))}
              </select>
            </Campo>

            <Campo etiqueta="Parroquia *">
              <select
                required
                disabled={!form.nombre_municipio}
                className={estiloInput}
                value={form.nombre_parroquia}
                onChange={(e) => setForm({ ...form, nombre_parroquia: e.target.value })}
              >
                <option value="">Seleccione…</option>
                {parroquiasFiltradas.map((p) => (
                  <option key={p.nombre_parroquia} value={p.nombre_parroquia}>{p.nombre_parroquia}</option>
                ))}
              </select>
            </Campo>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo etiqueta="Nombre del hito *">
              <input
                required
                className={estiloInput}
                value={form.nombre_hito}
                onChange={(e) => setForm({ ...form, nombre_hito: e.target.value })}
                placeholder="Ej.: Plaza Bolívar"
              />
            </Campo>
            <Campo etiqueta="Estado operativo *">
              <select
                required
                className={estiloInput}
                value={form.estado_operativo}
                onChange={(e) => setForm({ ...form, estado_operativo: e.target.value })}
              >
                {ESTADOS_OPERATIVOS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Campo>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Campo etiqueta="Latitud *" ayuda="[-90, 90]">
              <input required type="number" step="0.000001" className={estiloInput} value={form.latitud} onChange={(e) => setForm({ ...form, latitud: e.target.value })} />
            </Campo>
            <Campo etiqueta="Longitud *" ayuda="[-180, 180]">
              <input required type="number" step="0.000001" className={estiloInput} value={form.longitud} onChange={(e) => setForm({ ...form, longitud: e.target.value })} />
            </Campo>
            <Campo etiqueta="Elevación (m s. n. m.) *">
              <input required type="number" step="0.01" className={estiloInput} value={form.elevacion} onChange={(e) => setForm({ ...form, elevacion: e.target.value })} />
            </Campo>
            <Campo etiqueta="Altura en estructura (m)" ayuda="Opcional (pisos/niveles)">
              <input type="number" step="0.01" className={estiloInput} value={form.altura_en_estructura} onChange={(e) => setForm({ ...form, altura_en_estructura: e.target.value })} />
            </Campo>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-gray-700">Categorías * (al menos una — R61)</span>
            <Casillas
              opciones={opciones.categorias}
              valor={form.categorias}
              onChange={(cats) => setForm({ ...form, categorias: cats })}
            />
          </div>

          {/* Horarios y libre acceso (R42, R43, R45) */}
          <div className="space-y-3 rounded border border-gray-200 bg-gray-50/70 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
              <input
                type="checkbox"
                checked={form.libre_acceso}
                onChange={(e) => {
                  const libre = e.target.checked;
                  setForm((f) => ({
                    ...f,
                    libre_acceso: libre,
                    horarios: libre
                      ? []
                      : f.horarios.length
                        ? f.horarios
                        : [{ dia_semana: 'lunes', hora_apertura: '09:00', hora_cierre: '17:00' }],
                  }));
                }}
              />
              Hito de libre acceso (espacio abierto 24/7 sin horarios — R45)
            </label>

            {form.libre_acceso ? (
              <p className="text-xs text-gray-600">
                Los hitos de libre acceso no registran franjas horarias.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Horarios de visita * (sin solapes — R42, R43)</span>
                  <button
                    type="button"
                    className={estiloBotonSecundario}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        horarios: [...f.horarios, { dia_semana: 'lunes', hora_apertura: '09:00', hora_cierre: '17:00' }],
                      }))
                    }
                  >
                    + Agregar horario
                  </button>
                </div>

                {form.horarios.map((hor, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4 items-end">
                    <select
                      className={estiloInput}
                      value={hor.dia_semana}
                      onChange={(e) => {
                        const copia = [...form.horarios];
                        copia[idx] = { ...copia[idx], dia_semana: e.target.value };
                        setForm({ ...form, horarios: copia });
                      }}
                    >
                      {DIAS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <input
                      type="time"
                      required
                      className={estiloInput}
                      value={hor.hora_apertura}
                      onChange={(e) => {
                        const copia = [...form.horarios];
                        copia[idx] = { ...copia[idx], hora_apertura: e.target.value };
                        setForm({ ...form, horarios: copia });
                      }}
                    />
                    <input
                      type="time"
                      required
                      className={estiloInput}
                      value={hor.hora_cierre}
                      onChange={(e) => {
                        const copia = [...form.horarios];
                        copia[idx] = { ...copia[idx], hora_cierre: e.target.value };
                        setForm({ ...form, horarios: copia });
                      }}
                    />
                    <button
                      type="button"
                      className={estiloBotonPeligro}
                      disabled={form.horarios.length <= 1}
                      onClick={() => setForm((f) => ({ ...f, horarios: f.horarios.filter((_, i) => i !== idx) }))}
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Accesos a la red de vías */}
          <div className="space-y-2 rounded border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Accesos desde la red de vías (accede_por)</span>
              <button
                type="button"
                className={estiloBotonSecundario}
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    accesos: [...f.accesos, { tramoKey: '', cod_via: '', num_tramo: '', distancia_inicio: '0' }],
                  }))
                }
              >
                + Agregar acceso
              </button>
            </div>
            {form.accesos.length === 0 && (
              <p className="text-xs text-gray-500">Sin tramos de acceso registrados todavía.</p>
            )}
            {form.accesos.map((acc, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4 items-end">
                <select
                  className={`${estiloInput} sm:col-span-2`}
                  value={acc.tramoKey}
                  onChange={(e) => {
                    const [cod_via, num_tramo] = e.target.value.split('-');
                    const copia = [...form.accesos];
                    copia[idx] = { ...copia[idx], tramoKey: e.target.value, cod_via, num_tramo };
                    setForm({ ...form, accesos: copia });
                  }}
                >
                  <option value="">Seleccione un tramo…</option>
                  {opciones.tramos.map((t) => (
                    <option key={`${t.cod_via}-${t.num_tramo}`} value={`${t.cod_via}-${t.num_tramo}`}>
                      {t.nombre_via} — Tramo {t.num_tramo} (long. {t.longitud} m)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Distancia desde inicio (m)"
                  className={estiloInput}
                  value={acc.distancia_inicio}
                  onChange={(e) => {
                    const copia = [...form.accesos];
                    copia[idx] = { ...copia[idx], distancia_inicio: e.target.value };
                    setForm({ ...form, accesos: copia });
                  }}
                />
                <button
                  type="button"
                  className={estiloBotonPeligro}
                  onClick={() => setForm((f) => ({ ...f, accesos: f.accesos.filter((_, i) => i !== idx) }))}
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>

          {!esNuevo && paradas.length > 0 && (
            <div className="rounded border border-gray-200 bg-gray-50 p-3 text-sm">
              <p className="font-medium text-gray-700 mb-1">Paradas de transporte cercanas ({paradas.length})</p>
              <ul className="list-disc pl-5 text-gray-600">
                {paradas.map((p) => (
                  <li key={p.cod_terminal}>
                    {p.nombre} ({p.modalidad}) — {p.estado_disponibilidad}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Link href="/hitos" className={estiloBotonSecundario}>
              Cancelar
            </Link>
            <button type="submit" disabled={enviando} className={estiloBoton}>
              {enviando ? 'Guardando…' : esNuevo ? 'Crear hito' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      )}

      {/* PESTAÑA 2: EVENTOS CULTURALES (REQ-CRUD-04) */}
      {pestana === 'eventos' && (
        <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
          {esNuevo ? (
            <Aviso tipo="info">Guarde primero el hito para poder registrar eventos culturales.</Aviso>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">Agenda de eventos culturales asociados a este hito (REQ-CRUD-04).</p>
                <button
                  type="button"
                  className={estiloBoton}
                  onClick={() =>
                    setModalEvento({
                      tipo: 'nuevo',
                      nombre_evento: '',
                      fecha_hora_inicio: '',
                      fecha_hora_fin: '',
                      descripcion: '',
                      enviando: false,
                      error: null,
                    })
                  }
                >
                  + Nuevo evento
                </button>
              </div>

              {eventos.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">No hay eventos registrados para este hito.</p>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-200 rounded">
                  {eventos.map((ev) => (
                    <div key={`${ev.nombre_evento}|${ev.fecha_hora_inicio}`} className="flex flex-wrap items-start justify-between gap-3 p-3">
                      <div className="space-y-0.5">
                        <p className="font-medium text-gray-900">{ev.nombre_evento}</p>
                        <p className="text-xs text-gray-600">
                          {fechaHora(ev.fecha_hora_inicio)} — {fechaHora(ev.fecha_hora_fin)}
                        </p>
                        {ev.descripcion && <p className="text-sm text-gray-700">{ev.descripcion}</p>}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={estiloBotonSecundario}
                          onClick={() =>
                            setModalEvento({
                              tipo: 'editar',
                              nombre_evento_actual: ev.nombre_evento,
                              fecha_hora_inicio_actual: ev.fecha_hora_inicio,
                              nombre_evento: ev.nombre_evento,
                              fecha_hora_inicio: ev.fecha_hora_inicio,
                              fecha_hora_fin: ev.fecha_hora_fin,
                              descripcion: ev.descripcion ?? '',
                              enviando: false,
                              error: null,
                            })
                          }
                        >
                          Editar
                        </button>
                        <button type="button" className={estiloBotonPeligro} onClick={() => eliminarEvento(ev)}>
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* PESTAÑA 3: PUNTOS DE ANCLAJE RA (REQ-CRUD-05) */}
      {pestana === 'anclajes' && (
        <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
          {esNuevo ? (
            <Aviso tipo="info">Guarde primero el hito para poder registrar puntos de anclaje RA.</Aviso>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Recursos 3D geoespaciales e hipervínculos asociados a este hito (REQ-CRUD-05).
                </p>
                <button
                  type="button"
                  className={estiloBoton}
                  onClick={() => setModalAnclaje({ tipo: 'nuevo' })}
                >
                  + Nuevo anclaje RA
                </button>
              </div>

              {anclajes.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">Sin puntos de anclaje RA registrados.</p>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-200 rounded">
                  {anclajes.map((a) => (
                    <div key={a.num_anclaje} className="flex flex-wrap items-start justify-between gap-3 p-3 text-sm">
                      <div className="space-y-1">
                        <p className="font-medium text-gray-900">
                          Anclaje #{a.num_anclaje} — <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">{a.id_recurso_3d}</code>
                        </p>
                        <p className="text-xs text-gray-600">
                          Coords: {a.latitud}, {a.longitud} · Altitud suelo: {a.altitud_suelo} m · Radio: {a.radio_activacion} m · Escala: {a.escala}
                        </p>
                        <p className="text-xs text-gray-600">
                          Orientación: Azimut {a.azimut}° · Inclinación {a.inclinacion}° · Rotación {a.rotacion}°
                        </p>
                        {a.hipervinculos?.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {a.hipervinculos.map((url) => (
                              <a key={url} href={url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">
                                {url}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={estiloBotonSecundario}
                          onClick={() =>
                            setModalAnclaje({
                              tipo: 'editar',
                              anclaje: {
                                ...a,
                                nombre_estado: form.nombre_estado,
                                nombre_municipio: form.nombre_municipio,
                                nombre_parroquia: form.nombre_parroquia,
                                nombre_hito: form.nombre_hito,
                              },
                            })
                          }
                        >
                          Editar
                        </button>
                        <button type="button" className={estiloBotonPeligro} onClick={() => eliminarAnclaje(a)}>
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* MODAL EVENTO */}
      {modalEvento && (
        <Modal
          titulo={modalEvento.tipo === 'nuevo' ? 'Nuevo evento cultural' : 'Editar evento cultural'}
          onCerrar={() => setModalEvento(null)}
          ancho="max-w-lg"
        >
          <form onSubmit={guardarEvento} className="space-y-4">
            <Aviso>{modalEvento.error}</Aviso>
            <Campo etiqueta="Nombre del evento *">
              <input
                required
                className={estiloInput}
                value={modalEvento.nombre_evento}
                onChange={(e) => setModalEvento({ ...modalEvento, nombre_evento: e.target.value })}
              />
            </Campo>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Campo etiqueta="Inicio *">
                <input
                  required
                  type="datetime-local"
                  className={estiloInput}
                  value={modalEvento.fecha_hora_inicio}
                  onChange={(e) => setModalEvento({ ...modalEvento, fecha_hora_inicio: e.target.value })}
                />
              </Campo>
              <Campo etiqueta="Fin *" ayuda="Debe ser posterior al inicio (R44).">
                <input
                  required
                  type="datetime-local"
                  className={estiloInput}
                  value={modalEvento.fecha_hora_fin}
                  onChange={(e) => setModalEvento({ ...modalEvento, fecha_hora_fin: e.target.value })}
                />
              </Campo>
            </div>
            <Campo etiqueta="Descripción">
              <textarea
                rows={3}
                className={estiloInput}
                value={modalEvento.descripcion}
                onChange={(e) => setModalEvento({ ...modalEvento, descripcion: e.target.value })}
              />
            </Campo>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModalEvento(null)}>
                Cancelar
              </button>
              <button type="submit" disabled={modalEvento.enviando} className={estiloBoton}>
                {modalEvento.enviando ? 'Guardando…' : 'Guardar evento'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL ANCLAJE RA */}
      {modalAnclaje && (
        <Modal
          titulo={modalAnclaje.tipo === 'nuevo' ? 'Nuevo punto de anclaje RA' : `Editar anclaje #${modalAnclaje.anclaje.num_anclaje}`}
          onCerrar={() => setModalAnclaje(null)}
          ancho="max-w-2xl"
        >
          <FormAnclaje
            hitoFijo={{
              nombre_estado: form.nombre_estado,
              nombre_municipio: form.nombre_municipio,
              nombre_parroquia: form.nombre_parroquia,
              nombre_hito: form.nombre_hito,
              latitud: form.latitud,
              longitud: form.longitud,
            }}
            inicial={modalAnclaje.anclaje}
            onGuardado={(msg) => {
              setModalAnclaje(null);
              setMensaje(msg);
              cargarTodo();
            }}
            onCancelar={() => setModalAnclaje(null)}
          />
        </Modal>
      )}
    </div>
  );
}