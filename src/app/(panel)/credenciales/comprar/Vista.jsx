'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — V-07 Comprar credencial (REQ-CRUD-15)
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Trash2 } from 'lucide-react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput } from '@/components/ui/Formulario';
import { btnPrimario, btnSecundario, btnPeligroSuave } from '@/modulos/territorio/estilos';
import { bs, fechaHora } from '@/lib/formato';
import { llamar, conParametros } from '@/lib/cliente';

function ahoraLocalInput() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function PaginaComprarCredencial() {
  const [opciones, setOpciones] = useState({
    rol: '',
    experiencias: [],
    hitos: [],
    comercios: [],
    guias: [],
    visitantes: [],
  });
  const [cargando, setCargando] = useState(true);
  const [tipo, setTipo] = useState('experiencia');
  const [form, setForm] = useState({
    visitanteKey: '',
    expKey: '',
    hitoKey: '',
    rif_servicio: '',
    tipo_validador: 'guia',
    rif_validador: '',
    guiaKey: '',
    fecha_hora_programada: ahoraLocalInput(),
    cantidad_beneficiarios: 1,
    monto_abonado: '0',
    detalles_servicio: [''],
  });
  const [cupos, setCupos] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [emitida, setEmitida] = useState(null);

  useEffect(() => {
    llamar('/api/credenciales/opciones').then((r) => {
      if (r.ok) {
        setOpciones(r.datos);
      } else {
        setError(r.error);
      }
      setCargando(false);
    });
  }, []);

  const expSeleccionada = opciones.experiencias.find(
    (e) => `${e.titulo}|${e.fecha_activacion}` === form.expKey,
  );

  useEffect(() => {
    if (tipo !== 'experiencia' || !expSeleccionada || !form.fecha_hora_programada) {
      setCupos(null);
      return;
    }
    const url = conParametros('/api/credenciales/opciones', {
      titulo: expSeleccionada.titulo,
      fecha_activacion: expSeleccionada.fecha_activacion,
      fecha_hora: form.fecha_hora_programada,
    });
    llamar(url).then((r) => {
      if (r.ok) setCupos(r.datos.cupos_disponibles);
      else setCupos(null);
    });
  }, [tipo, expSeleccionada, form.fecha_hora_programada]);

  const montoCalculadoExp = expSeleccionada
    ? Number(expSeleccionada.precio_final) * Number(form.cantidad_beneficiarios || 1)
    : 0;

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEmitida(null);
    setEnviando(true);

    const payload = {
      tipo_reserva: tipo,
      fecha_hora_programada: form.fecha_hora_programada,
      cantidad_beneficiarios: Number(form.cantidad_beneficiarios),
    };

    if (opciones.rol === 'administrador') {
      const [tipo_doc_adq, num_doc_adq] = form.visitanteKey.split('|');
      payload.tipo_doc_adq = tipo_doc_adq;
      payload.num_doc_adq = num_doc_adq;
    }

    if (tipo === 'experiencia') {
      if (!expSeleccionada) {
        setEnviando(false);
        return setError('Debe seleccionar una experiencia promocional');
      }
      payload.titulo_exp = expSeleccionada.titulo;
      payload.fecha_act_exp = expSeleccionada.fecha_activacion;
      payload.tipo_validador = form.tipo_validador;
    } else if (tipo === 'hito') {
      const [estado_hito, municipio_hito, parroquia_hito, nombre_hito] = form.hitoKey.split('|');
      payload.estado_hito = estado_hito;
      payload.municipio_hito = municipio_hito;
      payload.parroquia_hito = parroquia_hito;
      payload.nombre_hito = nombre_hito;
      payload.monto_abonado = Number(form.monto_abonado || 0);
      payload.tipo_validador = form.tipo_validador;
      if (form.tipo_validador === 'comercio') {
        payload.rif_validador = form.rif_validador;
      } else {
        const [rtn_validador, licencia_validador] = form.guiaKey.split('|');
        payload.rtn_validador = rtn_validador;
        payload.licencia_validador = licencia_validador;
      }
    } else if (tipo === 'servicio') {
      payload.rif_servicio = form.rif_servicio;
      payload.monto_abonado = Number(form.monto_abonado || 0);
      payload.detalles_servicio = form.detalles_servicio.map((d) => d.trim()).filter(Boolean);
    }

    const r = await llamar('/api/credenciales', 'POST', payload);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    setEmitida(r.datos);
  }

  if (cargando) return <p className="text-sm text-gray-500">Cargando catálogo de reservas…</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          Reserve acceso a una experiencia promocional, un hito turístico o un servicio comercial (REQ-CRUD-15).
        </p>
        <Link href="/credenciales" className={btnSecundario}>
          Ver mis credenciales
        </Link>
      </div>

      <Aviso>{error}</Aviso>

      {emitida && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                Credencial emitida correctamente
              </p>
              <p className="text-xl font-bold font-mono text-gray-900">{emitida.cod_verificacion}</p>
              <p className="text-sm text-gray-700">
                Fecha programada: <strong>{fechaHora(emitida.fecha_hora_programada)}</strong> · Beneficiarios:{' '}
                <strong>{emitida.cantidad_beneficiarios}</strong> · Monto:{' '}
                <strong>{bs(Number(emitida.monto_abonado ?? 0))}</strong>
              </p>
              <div className="pt-2">
                <Link href="/credenciales" className={btnPrimario}>
                  Ir a Mis credenciales
                </Link>
              </div>
            </div>
            <div className="rounded-lg bg-white p-3 shadow-sm border border-emerald-200">
              <QRCodeSVG value={emitida.cod_verificacion} size={120} />
            </div>
          </div>
        </div>
      )}

      <form onSubmit={enviar} className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
        {opciones.rol === 'administrador' && (
          <Campo etiqueta="Visitante titular *" ayuda="Modo administrador: elija el visitante al que se emitirá la credencial.">
            <select
              required
              className={estiloInput}
              value={form.visitanteKey}
              onChange={(e) => setForm({ ...form, visitanteKey: e.target.value })}
            >
              <option value="">Seleccione un visitante…</option>
              {opciones.visitantes.map((v) => {
                const k = `${v.tipo_documento}|${v.num_documento}`;
                return (
                  <option key={k} value={k}>
                    {v.nombres} {v.apellidos} ({v.tipo_documento} {v.num_documento})
                  </option>
                );
              })}
            </select>
          </Campo>
        )}

        {/* Selector exclusivo del objeto de reserva */}
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-gray-700">¿Qué desea reservar? *</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { id: 'experiencia', titulo: 'Experiencia promocional', desc: 'Paquete con descuento y cupos' },
              { id: 'hito', titulo: 'Acceso a hito', desc: 'Entrada programada a un sitio' },
              { id: 'servicio', titulo: 'Servicio comercial', desc: 'Reserva en un comercio aliado' },
            ].map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => {
                  setTipo(op.id);
                  setError(null);
                }}
                className={`rounded-lg border p-3 text-left transition cursor-pointer ${
                  tipo === op.id
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50'
                }`}
              >
                <p className="text-sm font-semibold">{op.titulo}</p>
                <p className="text-xs text-gray-600">{op.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Bloque según tipo de reserva */}
        {tipo === 'experiencia' && (
          <div className="space-y-4">
            <Campo etiqueta="Experiencia promocional vigente *">
              <select
                required
                className={estiloInput}
                value={form.expKey}
                onChange={(e) => setForm({ ...form, expKey: e.target.value })}
              >
                <option value="">Seleccione una experiencia…</option>
                {opciones.experiencias.map((exp) => {
                  const k = `${exp.titulo}|${exp.fecha_activacion}`;
                  return (
                    <option key={k} value={k}>
                      {exp.titulo} — {bs(Number(exp.precio_final ?? 0))} ({exp.porcentaje_descuento}% desc.) · Vigente {exp.fecha_activacion} al {exp.fecha_vencimiento}
                    </option>
                  );
                })}
              </select>
            </Campo>

            {expSeleccionada && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1">
                <p className="font-medium text-gray-900">{expSeleccionada.titulo}</p>
                <p className="text-xs text-gray-600">{expSeleccionada.descripcion}</p>
                <p className="text-xs text-gray-700">
                  Ruta: <strong>{expSeleccionada.nombre_ruta}</strong> ({expSeleccionada.municipio_ruta}, {expSeleccionada.estado_ruta}) ·
                  Vigencia: <strong>{expSeleccionada.fecha_activacion}</strong> a <strong>{expSeleccionada.fecha_vencimiento}</strong> ·
                  Cupos: {expSeleccionada.cupo_minimo}–{expSeleccionada.cupo_maximo}
                </p>
                {cupos !== null && (
                  <p className={`text-xs font-semibold ${cupos > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    Cupos disponibles para esa fecha y hora: {cupos}
                  </p>
                )}
              </div>
            )}

            <Campo etiqueta="Validador al momento del canje *">
              <select
                className={estiloInput}
                value={form.tipo_validador}
                onChange={(e) => setForm({ ...form, tipo_validador: e.target.value })}
              >
                <option value="guia">
                  Guía de la experiencia{expSeleccionada ? `: ${expSeleccionada.nombre_guia}` : ''}
                </option>
                <option value="comercio">
                  Comercio promotor{expSeleccionada ? `: ${expSeleccionada.nombre_promotor}` : ''}
                </option>
              </select>
            </Campo>
          </div>
        )}

        {tipo === 'hito' && (
          <div className="space-y-4">
            <Campo etiqueta="Hito disponible *">
              <select
                required
                className={estiloInput}
                value={form.hitoKey}
                onChange={(e) => setForm({ ...form, hitoKey: e.target.value })}
              >
                <option value="">Seleccione un hito…</option>
                {opciones.hitos.map((h) => {
                  const k = `${h.nombre_estado}|${h.nombre_municipio}|${h.nombre_parroquia}|${h.nombre_hito}`;
                  return (
                    <option key={k} value={k}>
                      {h.nombre_hito} — {h.nombre_parroquia}, {h.nombre_estado} ({h.libre_acceso ? 'Libre acceso' : 'Con horario'})
                    </option>
                  );
                })}
              </select>
            </Campo>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Campo etiqueta="Tipo de validador *">
                <select
                  className={estiloInput}
                  value={form.tipo_validador}
                  onChange={(e) => setForm({ ...form, tipo_validador: e.target.value })}
                >
                  <option value="guia">Guía turístico</option>
                  <option value="comercio">Comercio aliado</option>
                </select>
              </Campo>

              {form.tipo_validador === 'guia' ? (
                <Campo etiqueta="Guía validador *">
                  <select
                    required
                    className={estiloInput}
                    value={form.guiaKey}
                    onChange={(e) => setForm({ ...form, guiaKey: e.target.value })}
                  >
                    <option value="">Seleccione un guía…</option>
                    {opciones.guias.map((g) => {
                      const k = `${g.num_rtn}|${g.cod_licencia}`;
                      return (
                        <option key={k} value={k}>
                          {g.nombres} {g.apellidos} ({g.zona})
                        </option>
                      );
                    })}
                  </select>
                </Campo>
              ) : (
                <Campo etiqueta="Comercio validador *">
                  <select
                    required
                    className={estiloInput}
                    value={form.rif_validador}
                    onChange={(e) => setForm({ ...form, rif_validador: e.target.value })}
                  >
                    <option value="">Seleccione un comercio…</option>
                    {opciones.comercios.map((c) => (
                      <option key={c.rif} value={c.rif}>
                        {c.razon_social} ({c.rif})
                      </option>
                    ))}
                  </select>
                </Campo>
              )}
            </div>
          </div>
        )}

        {tipo === 'servicio' && (
          <div className="space-y-4">
            <Campo etiqueta="Comercio prestador del servicio *" ayuda="El mismo comercio validará la credencial al canjearla.">
              <select
                required
                className={estiloInput}
                value={form.rif_servicio}
                onChange={(e) => setForm({ ...form, rif_servicio: e.target.value })}
              >
                <option value="">Seleccione un comercio…</option>
                {opciones.comercios.map((c) => (
                  <option key={c.rif} value={c.rif}>
                    {c.razon_social} — {c.categoria_com} ({c.rif})
                  </option>
                ))}
              </select>
            </Campo>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Detalles del servicio reservado * (al menos uno)</span>
                <button
                  type="button"
                  className={btnSecundario}
                  onClick={() => setForm((f) => ({ ...f, detalles_servicio: [...f.detalles_servicio, ''] }))}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar detalle
                </button>
              </div>
              {form.detalles_servicio.map((det, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    required
                    className={estiloInput}
                    value={det}
                    onChange={(e) => {
                      const copia = [...form.detalles_servicio];
                      copia[idx] = e.target.value;
                      setForm({ ...form, detalles_servicio: copia });
                    }}
                    placeholder="Ej.: Degustación de café de origen y dulce criollo"
                  />
                  {form.detalles_servicio.length > 1 && (
                    <button
                      type="button"
                      className={btnPeligroSuave}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          detalles_servicio: f.detalles_servicio.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Quitar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Campos comunes: fecha/hora, beneficiarios y monto */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-gray-100 pt-4">
          <Campo etiqueta="Fecha y hora programada *">
            <input
              required
              type="datetime-local"
              className={estiloInput}
              value={form.fecha_hora_programada}
              onChange={(e) => setForm({ ...form, fecha_hora_programada: e.target.value })}
            />
          </Campo>

          <Campo etiqueta="Beneficiarios *">
            <input
              required
              type="number"
              min="1"
              className={estiloInput}
              value={form.cantidad_beneficiarios}
              onChange={(e) => setForm({ ...form, cantidad_beneficiarios: e.target.value })}
            />
          </Campo>

          {tipo === 'experiencia' ? (
            <Campo etiqueta="Total a abonar (calculado)">
              <input disabled className={estiloInput} value={bs(montoCalculadoExp)} />
            </Campo>
          ) : (
            <Campo etiqueta="Monto abonado (Bs.)" ayuda="≥ 0">
              <input
                required
                type="number"
                step="0.01"
                min="0"
                className={estiloInput}
                value={form.monto_abonado}
                onChange={(e) => setForm({ ...form, monto_abonado: e.target.value })}
              />
            </Campo>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Link href="/credenciales" className={btnSecundario}>
            Cancelar
          </Link>
          <button type="submit" disabled={enviando} className={btnPrimario}>
            {enviando ? 'Emitiendo…' : 'Emitir credencial'}
          </button>
        </div>
      </form>
    </div>
  );
}