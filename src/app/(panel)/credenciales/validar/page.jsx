'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — GC-02 Validar credencial (REQ-CON-07)
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { clasesChip } from '@/lib/estados';
import { fechaHora } from '@/lib/formato';
import { llamar, conParametros } from '@/lib/cliente';

export default function PaginaValidarCredencial() {
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState(null);
  const [asignadas, setAsignadas] = useState([]);
  const [consultando, setConsultando] = useState(false);
  const [canjeando, setCanjeando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  async function cargarAsignadas() {
    const r = await llamar('/api/credenciales?tamano=10&orden=fecha_hora_programada&dir=desc');
    if (r.ok) setAsignadas(r.datos.filas ?? []);
  }

  useEffect(() => {
    cargarAsignadas();
  }, []);

  async function verificar(codigoBuscar = codigo) {
    const limpio = String(codigoBuscar).trim();
    if (!limpio) return;
    setCodigo(limpio);
    setError(null);
    setMensaje(null);
    setConsultando(true);
    const r = await llamar(conParametros('/api/credenciales/validar', { codigo: limpio }));
    setConsultando(false);
    if (!r.ok) {
      setResultado(null);
      return setError(r.error);
    }
    setResultado(r.datos);
  }

  async function canjear() {
    if (!resultado?.cod_verificacion) return;
    setError(null);
    setMensaje(null);
    setCanjeando(true);
    const r = await llamar('/api/credenciales/validar', 'POST', {
      cod_verificacion: resultado.cod_verificacion,
    });
    setCanjeando(false);
    if (!r.ok) return setError(r.error);
    setMensaje(r.datos.mensaje);
    setResultado(r.datos.verificacion);
    cargarAsignadas();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Verifique el código de verificación presentado por el visitante y ejecute el canje en tiempo real (REQ-CON-07).
      </p>

      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          verificar();
        }}
        className="space-y-3 rounded-lg border border-gray-200 bg-white p-4"
      >
        <Campo etiqueta="Código de verificación *">
          <input
            required
            className={`${estiloInput} font-mono uppercase`}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej.: RV-2026-0001"
          />
        </Campo>
        <button type="submit" disabled={consultando} className={`${estiloBoton} w-full`}>
          {consultando ? 'Verificando…' : 'Verificar credencial'}
        </button>
      </form>

      {resultado && (
        <div
          className={`rounded-lg border p-4 space-y-3 ${
            resultado.es_canjeable
              ? 'border-emerald-300 bg-emerald-50/70'
              : 'border-amber-300 bg-amber-50/70'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-gray-900">{resultado.cod_verificacion}</span>
            {resultado.estado_actual && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${clasesChip(resultado.estado_actual)}`}>
                {resultado.estado_actual}
              </span>
            )}
          </div>

          <p className={`text-sm font-semibold ${resultado.es_canjeable ? 'text-emerald-800' : 'text-amber-900'}`}>
            {resultado.motivo}
          </p>

          {resultado.existe && (
            <dl className="grid grid-cols-2 gap-y-1.5 text-xs text-gray-700 border-t border-black/10 pt-2">
              <dt className="text-gray-500">Tipo:</dt>
              <dd className="uppercase font-medium">{resultado.tipo_reserva}</dd>
              <dt className="text-gray-500">Reserva:</dt>
              <dd className="font-medium text-gray-900">{resultado.descripcion_reserva}</dd>
              <dt className="text-gray-500">Programada:</dt>
              <dd>{fechaHora(resultado.fecha_hora_programada)}</dd>
              <dt className="text-gray-500">Beneficiarios:</dt>
              <dd>{resultado.cantidad_beneficiarios}</dd>
              <dt className="text-gray-500">Monto:</dt>
              <dd>${Number(resultado.monto_abonado ?? 0).toFixed(2)}</dd>
            </dl>
          )}

          {resultado.detalles_servicio?.length > 0 && (
            <div className="rounded bg-white/80 p-2 text-xs text-gray-700">
              <p className="font-medium mb-1">Detalles del servicio:</p>
              <ul className="list-disc pl-4">
                {resultado.detalles_servicio.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
          )}

          {resultado.es_canjeable && (
            <button type="button" disabled={canjeando} onClick={canjear} className={`${estiloBoton} w-full`}>
              {canjeando ? 'Canjeando…' : 'Confirmar canje ahora'}
            </button>
          )}
        </div>
      )}

      {/* Lista rápida de credenciales asignadas al comercio/guía conectado */}
      <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Credenciales asignadas a tu cuenta ({asignadas.length})
        </p>
        {asignadas.length === 0 ? (
          <p className="text-xs text-gray-500">No hay credenciales asignadas para validar.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {asignadas.map((c) => (
              <div key={c.cod_verificacion} className="flex items-center justify-between gap-2 py-2 text-xs">
                <div>
                  <p className="font-mono font-semibold text-gray-900">{c.cod_verificacion}</p>
                  <p className="text-gray-600">{c.descripcion_reserva}</p>
                  <p className="text-gray-500">{fechaHora(c.fecha_hora_programada)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${clasesChip(c.estado)}`}>
                    {c.estado}
                  </span>
                  <button
                    type="button"
                    className={estiloBotonSecundario}
                    onClick={() => verificar(c.cod_verificacion)}
                  >
                    Cargar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}