'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — GC-01 Experiencias promocionales (REQ-CRUD-12)
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput } from '@/components/ui/Formulario';
import {
  btnPrimario,
  btnSecundario,
  btnPeligroSuave,
  btnPeligroSolido,
  selectCompacto,
} from '@/modulos/territorio/estilos';
import { codificarClave } from '@/modulos/territorio/clave';
import { bs } from '@/lib/formato';
import { llamar } from '@/lib/cliente';

function fechaCorta(iso) {
  if (!iso) return '—';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

function hoyISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function sumarDiasISO(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function badgeVigencia(estado) {
  if (estado === 'vigente') return 'bg-emerald-100 text-emerald-800';
  if (estado === 'próxima') return 'bg-blue-100 text-blue-800';
  return 'bg-gray-200 text-gray-700';
}

const COLUMNAS = [
  {
    clave: 'titulo',
    titulo: 'Experiencia',
    render: (f) => (
      <div>
        <p className="font-medium text-gray-900">{f.titulo}</p>
        {f.codigo_promocional && (
          <code className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
            {f.codigo_promocional}
          </code>
        )}
      </div>
    ),
  },
  {
    clave: 'nombre_ruta',
    titulo: 'Ruta',
    ordenable: false,
    render: (f) => (
      <div className="text-xs">
        <p className="font-medium text-gray-800">{f.nombre_ruta}</p>
        <p className="text-gray-500">{f.municipio_ruta}, {f.estado_ruta}</p>
      </div>
    ),
  },
  {
    clave: 'fecha_activacion',
    titulo: 'Vigencia',
    render: (f) => (
      <span className="text-xs">
        {fechaCorta(f.fecha_activacion)} → {fechaCorta(f.fecha_vencimiento)}
      </span>
    ),
  },
  {
    clave: 'precio_total',
    titulo: 'Precio final',
    render: (f) => (
      <div className="text-xs">
        <p className="font-semibold text-gray-900">{bs(Number(f.precio_final ?? 0))}</p>
        {Number(f.porcentaje_descuento) > 0 && (
          <p className="text-emerald-700">-{Number(f.porcentaje_descuento)}% (base {bs(Number(f.precio_total ?? 0))})</p>
        )}
      </div>
    ),
  },
  {
    clave: 'cupo_maximo',
    titulo: 'Cupos',
    render: (f) => `${f.cupo_minimo}–${f.cupo_maximo}`,
  },
  {
    clave: 'contenido',
    titulo: 'Incluye',
    ordenable: false,
    render: (f) => (
      <span className="text-xs text-gray-600">
        {f.num_hitos} hito(s) · {f.num_servicios} serv.
      </span>
    ),
  },
  {
    clave: 'estado_vigencia',
    titulo: 'Estado',
    ordenable: false,
    render: (f) => (
      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${badgeVigencia(f.estado_vigencia)}`}>
        {f.estado_vigencia}
      </span>
    ),
  },
];

function FormExperiencia({ opciones, inicial, onGuardado, onCancelar }) {
  const esEdicion = Boolean(inicial);
  const actor = opciones.actor;
  const esComercio = actor?.rol === 'comercio';
  const esGuia = actor?.rol === 'guia';

  const rutasDisponibles = esGuia
    ? opciones.rutas.filter((r) =>
        opciones.adscritos.some(
          (a) =>
            a.num_rtn === actor.num_rtn &&
            a.cod_licencia === actor.cod_licencia &&
            a.nombre_estado === r.nombre_estado &&
            a.nombre_municipio === r.nombre_municipio &&
            a.nombre_ruta === r.nombre_ruta,
        ),
      )
    : opciones.rutas;

  const [form, setForm] = useState({
    titulo: inicial?.titulo ?? '',
    fecha_activacion: inicial?.fecha_activacion ?? hoyISO(),
    fecha_vencimiento: inicial?.fecha_vencimiento ?? sumarDiasISO(30),
    descripcion: inicial?.descripcion ?? '',
    precio_total: inicial?.precio_total ?? '',
    porcentaje_descuento: inicial?.porcentaje_descuento ?? '0',
    cupo_minimo: inicial?.cupo_minimo ?? '2',
    cupo_maximo: inicial?.cupo_maximo ?? '15',
    codigo_promocional: inicial?.codigo_promocional ?? '',
    rutaKey: inicial ? `${inicial.estado_ruta}|${inicial.municipio_ruta}|${inicial.nombre_ruta}` : '',
    rif_promotor: esComercio ? actor.rif : (inicial?.rif_promotor ?? ''),
    guiaKey: esGuia
      ? `${actor.num_rtn}|${actor.cod_licencia}`
      : inicial
        ? `${inicial.num_rtn_guia}|${inicial.cod_licencia_guia}`
        : '',
    hitosKeys: (inicial?.hitos ?? []).map(
      (h) => `${h.nombre_estado}|${h.nombre_municipio}|${h.nombre_parroquia}|${h.nombre_hito}`,
    ),
    servicios: (inicial?.servicios ?? []).map((s) => ({
      rif_comercio: s.rif_comercio,
      detalles: s.detalles?.length ? [...s.detalles] : [''],
    })),
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const [estRuta, munRuta, nomRuta] = form.rutaKey ? form.rutaKey.split('|') : ['', '', ''];

  const guiasDeRuta = form.rutaKey
    ? opciones.adscritos.filter(
        (a) => a.nombre_estado === estRuta && a.nombre_municipio === munRuta && a.nombre_ruta === nomRuta,
      )
    : [];

  const hitosDeRuta = form.rutaKey
    ? opciones.pasosHitos.filter(
        (p) => p.nombre_estado === estRuta && p.nombre_municipio === munRuta && p.nombre_ruta === nomRuta,
      )
    : [];

  const precioFinal = (() => {
    const base = Number(form.precio_total || 0);
    const desc = Number(form.porcentaje_descuento || 0);
    if (Number.isNaN(base) || Number.isNaN(desc)) return '0.00';
    return (base * (1 - desc / 100)).toFixed(2);
  })();

  function cambiarRuta(nuevaRutaKey) {
    setForm((f) => ({
      ...f,
      rutaKey: nuevaRutaKey,
      guiaKey: esGuia ? f.guiaKey : '',
      hitosKeys: [],
    }));
  }

  function toggleHito(key) {
    setForm((f) => ({
      ...f,
      hitosKeys: f.hitosKeys.includes(key)
        ? f.hitosKeys.filter((k) => k !== key)
        : [...f.hitosKeys, key],
    }));
  }

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    if (!form.rutaKey) return setError('Debe seleccionar una ruta');

    const [estado_ruta, municipio_ruta, nombre_ruta] = form.rutaKey.split('|');
    const [num_rtn_guia, cod_licencia_guia] = form.guiaKey.split('|');

    const hitos = form.hitosKeys.map((k) => {
      const [nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito] = k.split('|');
      return { nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito };
    });

    const servicios = form.servicios
      .filter((s) => s.rif_comercio)
      .map((s) => ({
        rif_comercio: s.rif_comercio,
        detalles: s.detalles.map((d) => d.trim()).filter(Boolean),
      }));

    setEnviando(true);
    const payload = {
      titulo: form.titulo,
      fecha_activacion: form.fecha_activacion,
      fecha_vencimiento: form.fecha_vencimiento,
      descripcion: form.descripcion,
      precio_total: Number(form.precio_total),
      porcentaje_descuento: Number(form.porcentaje_descuento || 0),
      cupo_minimo: Number(form.cupo_minimo),
      cupo_maximo: Number(form.cupo_maximo),
      codigo_promocional: form.codigo_promocional.trim() || null,
      rif_promotor: form.rif_promotor,
      num_rtn_guia,
      cod_licencia_guia,
      estado_ruta,
      municipio_ruta,
      nombre_ruta,
      hitos,
      servicios,
    };

    const url = esEdicion
      ? `/api/experiencias/${codificarClave([inicial.titulo, inicial.fecha_activacion])}`
      : '/api/experiencias';

    const r = await llamar(url, esEdicion ? 'PUT' : 'POST', payload);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(esEdicion ? 'Experiencia promocional actualizada' : 'Experiencia promocional registrada');
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Aviso>{error}</Aviso>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Campo etiqueta="Título de la experiencia *" className="sm:col-span-2">
          <input
            required
            className={estiloInput}
            value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            placeholder="Ej.: Recorrido gastronómico por el Casco Histórico"
          />
        </Campo>
        <Campo etiqueta="Código promocional" ayuda="Opcional (único)">
          <input
            className={`${estiloInput} font-mono uppercase`}
            value={form.codigo_promocional}
            onChange={(e) => setForm({ ...form, codigo_promocional: e.target.value })}
            placeholder="Ej.: CARACAS20"
          />
        </Campo>
      </div>

      <Campo etiqueta="Descripción *">
        <textarea
          required
          rows={2}
          className={estiloInput}
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          placeholder="Detalle lo que incluye el paquete, punto de encuentro y beneficios…"
        />
      </Campo>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Campo etiqueta="Activación *">
          <input
            required
            type="date"
            className={estiloInput}
            value={form.fecha_activacion}
            onChange={(e) => setForm({ ...form, fecha_activacion: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Vencimiento *">
          <input
            required
            type="date"
            className={estiloInput}
            value={form.fecha_vencimiento}
            onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Precio base (Bs.) *">
          <input
            required
            type="number"
            step="0.01"
            min="0"
            className={estiloInput}
            value={form.precio_total}
            onChange={(e) => setForm({ ...form, precio_total: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Descuento (%) *" ayuda={`Final: ${bs(Number(precioFinal || 0))}`}>
          <input
            required
            type="number"
            step="0.01"
            min="0"
            max="100"
            className={estiloInput}
            value={form.porcentaje_descuento}
            onChange={(e) => setForm({ ...form, porcentaje_descuento: e.target.value })}
          />
        </Campo>
        <div className="grid grid-cols-2 gap-1.5">
          <Campo etiqueta="Mín. *">
            <input
              required
              type="number"
              min="1"
              className={estiloInput}
              value={form.cupo_minimo}
              onChange={(e) => setForm({ ...form, cupo_minimo: e.target.value })}
            />
          </Campo>
          <Campo etiqueta="Máx. *">
            <input
              required
              type="number"
              min="1"
              className={estiloInput}
              value={form.cupo_maximo}
              onChange={(e) => setForm({ ...form, cupo_maximo: e.target.value })}
            />
          </Campo>
        </div>
      </div>

      {/* Ruta, Comercio promotor y Guía adscrito */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-gray-100 pt-3">
        <Campo etiqueta="Ruta asociada *" ayuda={esGuia ? 'Solo rutas donde está adscrito (R51)' : 'Define los hitos y guías válidos'}>
          <select
            required
            className={estiloInput}
            value={form.rutaKey}
            onChange={(e) => cambiarRuta(e.target.value)}
          >
            <option value="">Seleccione una ruta…</option>
            {rutasDisponibles.map((r) => {
              const k = `${r.nombre_estado}|${r.nombre_municipio}|${r.nombre_ruta}`;
              return (
                <option key={k} value={k}>
                  {r.nombre_ruta} ({r.nombre_municipio}, {r.nombre_estado})
                </option>
              );
            })}
          </select>
        </Campo>

        <Campo etiqueta="Comercio promotor *">
          <select
            required
            disabled={esComercio}
            className={estiloInput}
            value={form.rif_promotor}
            onChange={(e) => setForm({ ...form, rif_promotor: e.target.value })}
          >
            <option value="">Seleccione un comercio…</option>
            {opciones.comercios.map((c) => (
              <option key={c.rif} value={c.rif}>
                {c.razon_social} ({c.rif})
              </option>
            ))}
          </select>
        </Campo>

        <Campo etiqueta="Guía director * (R51)" ayuda="Debe estar adscrito a la ruta">
          <select
            required
            disabled={esGuia || !form.rutaKey}
            className={estiloInput}
            value={form.guiaKey}
            onChange={(e) => setForm({ ...form, guiaKey: e.target.value })}
          >
            <option value="">{form.rutaKey ? 'Seleccione un guía…' : 'Elija ruta primero…'}</option>
            {esGuia ? (
              <option value={`${actor.num_rtn}|${actor.cod_licencia}`}>
                {actor.nombres} {actor.apellidos} ({actor.num_rtn})
              </option>
            ) : (
              guiasDeRuta.map((g) => {
                const k = `${g.num_rtn}|${g.cod_licencia}`;
                return (
                  <option key={k} value={k}>
                    {g.nombres} {g.apellidos} ({g.num_rtn})
                  </option>
                );
              })
            )}
          </select>
        </Campo>
      </div>

      {/* Hitos incluidos (R50) */}
      <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50/70 p-3">
        <span className="block text-sm font-medium text-gray-800">
          Hitos incluidos de la ruta (R50)
        </span>
        {!form.rutaKey ? (
          <p className="text-xs text-gray-500">Seleccione una ruta para ver los hitos que recorre.</p>
        ) : hitosDeRuta.length === 0 ? (
          <p className="text-xs text-gray-500">Esta ruta no tiene hitos registrados en sus pasos.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {hitosDeRuta.map((h) => {
              const k = `${h.estado_hito}|${h.municipio_hito}|${h.parroquia_hito}|${h.nombre_hito}`;
              const marcado = form.hitosKeys.includes(k);
              return (
                <label
                  key={k}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${
                    marcado
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-medium'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <input type="checkbox" checked={marcado} onChange={() => toggleHito(k)} />
                  {h.nombre_hito}
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Servicios comerciales incluidos */}
      <div className="space-y-2 rounded-lg border border-gray-200 p-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-800">
            Servicios comerciales incluidos (con sus beneficios/detalles)
          </span>
          <button
            type="button"
            className={btnSecundario}
            onClick={() =>
              setForm((f) => ({
                ...f,
                servicios: [...f.servicios, { rif_comercio: esComercio ? actor.rif : '', detalles: [''] }],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar servicio
          </button>
        </div>

        {form.servicios.length === 0 && (
          <p className="text-xs text-gray-500">Sin servicios comerciales incluidos todavía (recuerde incluir al menos un hito o un servicio).</p>
        )}

        {form.servicios.map((serv, sIdx) => (
          <div key={sIdx} className="space-y-2 rounded-lg border border-gray-200 bg-gray-50/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                required
                className={`${estiloInput} flex-1`}
                value={serv.rif_comercio}
                onChange={(e) => {
                  const copia = [...form.servicios];
                  copia[sIdx] = { ...copia[sIdx], rif_comercio: e.target.value };
                  setForm({ ...form, servicios: copia });
                }}
              >
                <option value="">Seleccione comercio aliado…</option>
                {opciones.comercios.map((c) => (
                  <option key={c.rif} value={c.rif}>
                    {c.razon_social} — {c.categoria_com}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={btnSecundario}
                onClick={() => {
                  const copia = [...form.servicios];
                  copia[sIdx] = { ...copia[sIdx], detalles: [...copia[sIdx].detalles, ''] };
                  setForm({ ...form, servicios: copia });
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Detalle
              </button>
              <button
                type="button"
                className={btnPeligroSuave}
                onClick={() => setForm((f) => ({ ...f, servicios: f.servicios.filter((_, i) => i !== sIdx) }))}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Quitar
              </button>
            </div>

            {serv.detalles.map((det, dIdx) => (
              <div key={dIdx} className="flex gap-2">
                <input
                  required
                  className={estiloInput}
                  value={det}
                  onChange={(e) => {
                    const copia = [...form.servicios];
                    const dets = [...copia[sIdx].detalles];
                    dets[dIdx] = e.target.value;
                    copia[sIdx] = { ...copia[sIdx], detalles: dets };
                    setForm({ ...form, servicios: copia });
                  }}
                  placeholder="Ej.: Café filtrado de origen + torta artesanal"
                />
                {serv.detalles.length > 1 && (
                  <button
                    type="button"
                    className={btnPeligroSuave}
                    onClick={() => {
                      const copia = [...form.servicios];
                      copia[sIdx] = {
                        ...copia[sIdx],
                        detalles: copia[sIdx].detalles.filter((_, i) => i !== dIdx),
                      };
                      setForm({ ...form, servicios: copia });
                    }}
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btnSecundario} onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className={btnPrimario}>
          {enviando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Publicar experiencia'}
        </button>
      </div>
    </form>
  );
}

export default function PaginaExperiencias() {
  const [version, setVersion] = useState(0);
  const [opciones, setOpciones] = useState(null);
  const [vigencia, setVigencia] = useState('');
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    llamar('/api/experiencias/opciones').then((r) => {
      if (r.ok) setOpciones(r.datos);
      else setError(r.error);
    });
  }, []);

  const puedeGestionar = ['comercio', 'guia', 'administrador'].includes(opciones?.actor?.rol);

  const guardado = (msg) => {
    setModal(null);
    setMensaje(msg);
    setVersion((v) => v + 1);
  };

  async function abrirEdicion(fila) {
    setMensaje(null);
    setError(null);
    const id = codificarClave([fila.titulo, fila.fecha_activacion]);
    const r = await llamar(`/api/experiencias/${id}`);
    if (!r.ok) return setError(r.error);
    setModal({ tipo: 'editar', experiencia: r.datos });
  }

  async function eliminar() {
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const f = modal.fila;
    const id = codificarClave([f.titulo, f.fecha_activacion]);
    const r = await llamar(`/api/experiencias/${id}`, 'DELETE');
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    guardado(`Experiencia "${f.titulo}" eliminada`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Paquetes y experiencias promocionales que combinan una ruta, hitos, un guía adscrito y servicios comerciales (REQ-CRUD-12).
        </p>
        {puedeGestionar && opciones && (
          <button
            type="button"
            className={btnPrimario}
            onClick={() => {
              setMensaje(null);
              setModal({ tipo: 'nuevo' });
            }}
          >
            <Plus className="h-4 w-4" />
            Nueva experiencia
          </button>
        )}
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filtrar por vigencia"
          className={`${selectCompacto} w-52`}
          value={vigencia}
          onChange={(e) => setVigencia(e.target.value)}
        >
          <option value="">Todas las vigencias</option>
          <option value="vigente">Vigentes hoy</option>
          <option value="proxima">Próximas</option>
          <option value="vencida">Vencidas</option>
        </select>
      </div>

      <TablaDatos
        url="/api/experiencias"
        columnas={COLUMNAS}
        version={version}
        filtros={{ vigencia }}
        claveFila={(f) => `${f.titulo}|${f.fecha_activacion}`}
        ordenInicial="fecha_activacion"
        dirInicial="desc"
        placeholder="Buscar por título, código promo o ruta…"
        acciones={
          puedeGestionar
            ? (fila) => (
                <div className="flex gap-2">
                  <button type="button" className={btnSecundario} onClick={() => abrirEdicion(fila)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    className={btnPeligroSuave}
                    onClick={() => {
                      setMensaje(null);
                      setModal({ tipo: 'eliminar', fila, enviando: false, error: null });
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </div>
              )
            : undefined
        }
      />

      {modal?.tipo === 'nuevo' && opciones && (
        <Modal titulo="Nueva experiencia promocional" onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <FormExperiencia opciones={opciones} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}

      {modal?.tipo === 'editar' && opciones && (
        <Modal titulo={`Editar experiencia — ${modal.experiencia.titulo}`} onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <FormExperiencia
            opciones={opciones}
            inicial={modal.experiencia}
            onGuardado={guardado}
            onCancelar={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar experiencia promocional" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm text-gray-700">
              ¿Eliminar la experiencia <strong>{modal.fila.titulo}</strong> (activada el{' '}
              {fechaCorta(modal.fila.fecha_activacion)})? Si ya tiene credenciales emitidas asociadas, no se podrá eliminar.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={btnSecundario} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="button" disabled={modal.enviando} className={btnPeligroSolido} onClick={eliminar}>
                {modal.enviando ? 'Eliminando…' : 'Eliminar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}