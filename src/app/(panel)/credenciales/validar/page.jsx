'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — GC-02 Validar credencial (REQ-CON-07)
import { useEffect, useState } from 'react';
import { ScanLine, CheckCircle2, RotateCcw } from 'lucide-react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput } from '@/components/ui/Formulario';
import { btnPrimario, btnSecundario } from '@/modulos/territorio/estilos';
import { clasesChip } from '@/lib/estados';
import { fechaHora } from '@/lib/formato';
import { llamar, conParametros } from '@/lib/cliente';

export default function PaginaValidarCredencial() {
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState(null);
  const [recienCanjeada, setRecienCanjeada] = useState(null);
  const [asignadas, setAsignadas] = useState([]);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [consultando, setConsultando] = useState(false);
  const [canjeando, setCanjeando] = useState(false);
  const [error, setError] = useState(null);

  async function cargarAsignadas() {
    const r = await llamar('/api/credenciales?tamano=15&orden=fecha_hora_programada&dir=desc');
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
    setRecienCanjeada(null);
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
    setCanjeando(true);
    const r = await llamar('/api/credenciales/validar', 'POST', {
      cod_verificacion: resultado.cod_verificacion,
    });
    setCanjeando(false);
    if (!r.ok) return setError(r.error);

    const horaCanje = new Date().toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setRecienCanjeada({ hora: horaCanje, mensaje: r.datos.mensaje });
    setResultado(r.datos.verificacion);
    cargarAsignadas();
  }

  function limpiarParaSiguiente() {
    setCodigo('');
    setResultado(null);
    setRecienCanjeada(null);
    setError(null);
  }

  const esExitoVisual = Boolean(recienCanjeada || resultado?.es_canjeable);
  const listaVisible = soloPendientes ? asignadas.filter((c) => c.estado === 'emitido') : asignadas;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm text-gray-600">
        Verifique el código de verificación presentado por el visitante y ejecute el canje en tiempo real (REQ-CON-07).
      </p>

      <Aviso>{error}</Aviso>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          verificar();
        }}
        className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-xs"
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
        <button type="submit" disabled={consultando} className={`${btnPrimario} w-full`}>
          <ScanLine className="h-4 w-4" />
          {consultando ? 'Verificando…' : 'Verificar credencial'}
        </button>
      </form>

      {resultado && (
        <div
          className={`rounded-xl border p-4 space-y-3 transition-all ${
            esExitoVisual
              ? 'border-emerald-400 bg-emerald-50/80'
              : 'border-amber-300 bg-amber-50/70'
          }`}
        >
          {recienCanjeada ? (
            <div className="flex items-center gap-3 rounded-lg bg-emerald-700 px-4 py-3 text-white shadow-sm">
              <CheckCircle2 className="h-7 w-7 shrink-0" />
              <div>
                <p className="text-sm font-bold">¡Credencial canjeada exitosamente!</p>
                <p className="text-xs text-emerald-100">
                  Registro confirmado hoy a las {recienCanjeada.hora} · Código {resultado.cod_verificacion}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-gray-900">{resultado.cod_verificacion}</span>
              {resultado.estado_actual && (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${clasesChip(resultado.estado_actual)}`}>
                  {resultado.estado_actual}
                </span>
              )}
            </div>
          )}

          {!recienCanjeada && (
            <p className={`text-sm font-semibold ${resultado.es_canjeable ? 'text-emerald-800' : 'text-amber-900'}`}>
              {resultado.motivo}
            </p>
          )}

          {resultado.existe && (
            <dl className="grid grid-cols-2 gap-y-1.5 text-xs text-gray-700 border-t border-black/10 pt-2">
              <dt className="text-gray-500">Estado:</dt>
              <dd>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${clasesChip(resultado.estado_actual)}`}>
                  {resultado.estado_actual}
                </span>
              </dd>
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
            <div className="rounded-lg bg-white/80 p-2.5 text-xs text-gray-700">
              <p className="font-medium mb-1">Detalles del servicio:</p>
              <ul className="list-disc pl-4">
                {resultado.detalles_servicio.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
          )}

          {resultado.es_canjeable && !recienCanjeada && (
            <button type="button" disabled={canjeando} onClick={canjear} className={`${btnPrimario} w-full`}>
              <CheckCircle2 className="h-4 w-4" />
              {canjeando ? 'Canjeando…' : 'Confirmar canje ahora'}
            </button>
          )}

          {recienCanjeada && (
            <button type="button" onClick={limpiarParaSiguiente} className={`${btnSecundario} w-full`}>
              <RotateCcw className="h-3.5 w-3.5" />
              Validar otra credencial
            </button>
          )}
        </div>
      )}

      {/* Lista rápida de credenciales asignadas */}
      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Credenciales asignadas ({listaVisible.length})
          </p>
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSoloPendientes(false)}
              className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                !soloPendientes ? 'bg-white text-emerald-800 shadow-xs' : 'text-gray-600'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setSoloPendientes(true)}
              className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                soloPendientes ? 'bg-white text-emerald-800 shadow-xs' : 'text-gray-600'
              }`}
            >
              Solo emitidas
            </button>
          </div>
        </div>

        {listaVisible.length === 0 ? (
          <p className="py-3 text-center text-xs text-gray-500">No hay credenciales en esta vista.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {listaVisible.map((c) => (
              <div key={c.cod_verificacion} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <p className="font-mono font-semibold text-gray-900">{c.cod_verificacion}</p>
                  <p className="text-gray-700">{c.descripcion_reserva}</p>
                  <p className="text-gray-500">{fechaHora(c.fecha_hora_programada)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${clasesChip(c.estado)}`}>
                    {c.estado}
                  </span>
                  <button
                    type="button"
                    className={btnSecundario}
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