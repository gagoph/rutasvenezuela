'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — V-08 Mis credenciales (REQ-CRUD-15)
import { useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, QrCode, XCircle, Copy, Check } from 'lucide-react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import {
  btnPrimario,
  btnSecundario,
  btnPeligroSuave,
  btnPeligroSolido,
  selectCompacto,
} from '@/modulos/territorio/estilos';
import { clasesChip } from '@/lib/estados';
import { bs, fechaHora } from '@/lib/formato';
import { llamar } from '@/lib/cliente';

const COLUMNAS = [
  {
    clave: 'cod_verificacion',
    titulo: 'Código',
    render: (f) => <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-semibold">{f.cod_verificacion}</code>,
  },
  {
    clave: 'tipo_reserva',
    titulo: 'Reserva',
    ordenable: false,
    render: (f) => (
      <div>
        <span className="font-medium text-gray-900">{f.descripcion_reserva}</span>
        <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 text-[11px] uppercase text-gray-600">
          {f.tipo_reserva}
        </span>
      </div>
    ),
  },
  {
    clave: 'fecha_hora_programada',
    titulo: 'Programada',
    render: (f) => fechaHora(f.fecha_hora_programada),
  },
  { clave: 'cantidad_beneficiarios', titulo: 'Pers.' },
  {
    clave: 'monto_abonado',
    titulo: 'Monto',
    render: (f) => bs(Number(f.monto_abonado ?? 0)),
  },
  {
    clave: 'estado',
    titulo: 'Estado',
    render: (f) => (
      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${clasesChip(f.estado)}`}>
        {f.estado}
      </span>
    ),
  },
];

export default function PaginaMisCredenciales({ rol }) {
  // Comprar y cancelar son del visitante titular (y del administrador); guía y comercio solo consultan.
  const puedeComprar = rol === 'visitante' || rol === 'administrador';
  const [version, setVersion] = useState(0);
  const [estado, setEstado] = useState('');
  const [tipo, setTipo] = useState('');
  const [modal, setModal] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  async function cancelarCredencial() {
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const r = await llamar(`/api/credenciales/${encodeURIComponent(modal.fila.cod_verificacion)}`, 'PATCH');
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    setModal(null);
    setMensaje(`Credencial ${modal.fila.cod_verificacion} cancelada`);
    setVersion((v) => v + 1);
  }

  function copiarCodigo(cod) {
    navigator.clipboard?.writeText(cod);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Credenciales digitales emitidas con código QR para presentar en el punto de canje (REQ-CRUD-15).
        </p>
        {puedeComprar && (
          <Link href="/credenciales/comprar" className={btnPrimario}>
            <Plus className="h-4 w-4" />
            Comprar credencial
          </Link>
        )}
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filtrar por estado"
          className={`${selectCompacto} w-48`}
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {['emitido', 'canjeado', 'vencido', 'cancelado'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filtrar por tipo"
          className={`${selectCompacto} w-52`}
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
        >
          <option value="">Todos los tipos</option>
          <option value="experiencia">Experiencia</option>
          <option value="hito">Hito</option>
          <option value="servicio">Servicio comercial</option>
        </select>
      </div>

      <TablaDatos
        url="/api/credenciales"
        columnas={COLUMNAS}
        version={version}
        filtros={{ estado, tipo }}
        claveFila={(f) => f.cod_verificacion}
        ordenInicial="fecha_hora_programada"
        dirInicial="desc"
        placeholder="Buscar por código, hito o experiencia…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button
              type="button"
              className={btnSecundario}
              onClick={() => {
                setMensaje(null);
                setCopiado(false);
                setModal({ tipo: 'ver', fila });
              }}
            >
              <QrCode className="h-3.5 w-3.5" />
              Ver QR
            </button>
            {puedeComprar && fila.estado === 'emitido' && (
              <button
                type="button"
                className={btnPeligroSuave}
                onClick={() => {
                  setMensaje(null);
                  setModal({ tipo: 'cancelar', fila, enviando: false, error: null });
                }}
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancelar
              </button>
            )}
          </div>
        )}
      />

      {modal?.tipo === 'ver' && (
        <Modal titulo="Pase digital de acceso" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-xs">
            <div className="bg-emerald-700 px-5 py-3 text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-100">RutasVenezuela · {modal.fila.tipo_reserva}</p>
                <p className="text-sm font-bold leading-snug">{modal.fila.descripcion_reserva}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${clasesChip(modal.fila.estado)}`}>
                {modal.fila.estado}
              </span>
            </div>

            <div className="flex flex-col items-center bg-gray-50/70 px-5 py-5 border-b border-dashed border-gray-300">
              <div className="rounded-xl bg-white p-3.5 shadow-sm border border-gray-200">
                <QRCodeSVG value={modal.fila.cod_verificacion} size={172} />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="font-mono text-base font-bold tracking-wide text-gray-900">
                  {modal.fila.cod_verificacion}
                </span>
                <button
                  type="button"
                  onClick={() => copiarCodigo(modal.fila.cod_verificacion)}
                  className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 cursor-pointer"
                  title="Copiar código"
                >
                  {copiado ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiado ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <dl className="grid grid-cols-2 gap-y-2 text-xs">
                <dt className="text-gray-500">Programada:</dt>
                <dd className="font-medium text-gray-900 text-right">{fechaHora(modal.fila.fecha_hora_programada)}</dd>
                {modal.fila.fecha_hora_canje && (
                  <>
                    <dt className="text-gray-500">Canjeada:</dt>
                    <dd className="font-medium text-emerald-700 text-right">{fechaHora(modal.fila.fecha_hora_canje)}</dd>
                  </>
                )}
                <dt className="text-gray-500">Beneficiarios:</dt>
                <dd className="font-medium text-gray-900 text-right">{modal.fila.cantidad_beneficiarios}</dd>
                <dt className="text-gray-500">Monto abonado:</dt>
                <dd className="font-semibold text-gray-900 text-right">{bs(Number(modal.fila.monto_abonado ?? 0))}</dd>
                <dt className="text-gray-500">Validador:</dt>
                <dd className="text-gray-900 text-right">{modal.fila.nombre_validador}</dd>
              </dl>

              {modal.fila.detalles_servicio?.length > 0 && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs">
                  <p className="font-semibold text-gray-700 mb-1">Detalles del servicio:</p>
                  <ul className="list-disc pl-4 text-gray-600 space-y-0.5">
                    {modal.fila.detalles_servicio.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button type="button" className={btnSecundario} onClick={() => setModal(null)}>
              Cerrar
            </button>
          </div>
        </Modal>
      )}

      {modal?.tipo === 'cancelar' && (
        <Modal titulo="Cancelar credencial" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm text-gray-700">
              ¿Cancelar la credencial <strong>{modal.fila.cod_verificacion}</strong> ({modal.fila.descripcion_reserva})?
              Esta acción liberará los cupos si correspondía a una experiencia y no se puede deshacer.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={btnSecundario} onClick={() => setModal(null)}>
                Volver
              </button>
              <button
                type="button"
                disabled={modal.enviando}
                className={btnPeligroSolido}
                onClick={cancelarCredencial}
              >
                {modal.enviando ? 'Cancelando…' : 'Confirmar cancelación'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}