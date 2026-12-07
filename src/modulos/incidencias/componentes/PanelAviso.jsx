'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// FVA-02 Aviso por correo de una incidencia crítica activa. Muestra a quién se avisa (visitantes con
// credenciales emitidas programadas en el período de la incidencia: fn_credenciales_afectadas),
// los accesos alternos (fn_tramos_alternos) y la vista previa del correo. "Abrir en el correo" abre
// el programa de correo con los visitantes en copia oculta (enlace mailto:), listo para enviar.
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import { fechaCorta } from './formato';

export default function PanelAviso({ numReporte, recienConfirmada = false }) {
  const [aviso, setAviso] = useState(null);
  const [error, setError] = useState(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    let activo = true;
    llamar(`/api/incidencias/${numReporte}/aviso`).then((r) => {
      if (!activo) return;
      if (r.ok) setAviso(r.datos); else setError(r.error);
    });
    return () => { activo = false; };
  }, [numReporte]);

  async function copiarCorreos() {
    await navigator.clipboard.writeText(aviso.destinatarios.map((d) => d.correo).join(', '));
    setCopiado(true);
  }

  if (error) return <Aviso>{error}</Aviso>;
  if (!aviso) return <p className="text-sm text-gray-500">Calculando a quién avisar…</p>;

  const n = aviso.destinatarios.length;
  return (
    <section aria-labelledby="titulo-aviso"
      className={`space-y-4 rounded-lg border p-4 ${recienConfirmada ? 'border-red-300 bg-red-50/40' : 'border-gray-200 bg-white'}`}>
      <div>
        <h2 id="titulo-aviso" className="text-base font-semibold text-gray-900">Aviso por correo a visitantes (FVA-02)</h2>
        <p className="mt-1 text-sm text-gray-700">
          {n === 0
            ? 'Ningún visitante tiene credenciales emitidas programadas en el período de esta incidencia.'
            : <>Se notificará por correo a <strong>{n} visitante(s)</strong> con <strong>{aviso.total_credenciales} credencial(es)</strong> programadas en este período.</>}
        </p>
      </div>

      {n > 0 && (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Visitante</th>
                <th scope="col" className="px-3 py-2 font-medium">Correo</th>
                <th scope="col" className="px-3 py-2 font-medium">Credenciales afectadas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-900">
              {aviso.destinatarios.map((d) => (
                <tr key={d.correo}>
                  <td className="px-3 py-2">{d.visitante}</td>
                  <td className="px-3 py-2">{d.correo}</td>
                  <td className="px-3 py-2">
                    <ul className="space-y-0.5">
                      {d.credenciales.map((c) => (
                        <li key={c.cod_verificacion}>
                          <span className="font-mono text-xs">{c.cod_verificacion}</span> · {fechaCorta(c.programada)} · {c.reserva}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aviso.alternos.length > 0 && (
        <p className="text-sm text-gray-700">
          <strong>Accesos alternos habilitados:</strong>{' '}
          {aviso.alternos.map((a) => `${a.nombre_via ?? `Vía ${a.cod_via}`} · Tramo ${a.num_tramo} (${a.nombre_hito})`).join('; ')}
        </p>
      )}

      {n > 0 && (
        <>
          <div className="rounded border border-gray-200 bg-white">
            <p className="border-b border-gray-200 px-3 py-2 text-sm"><span className="text-gray-500">Asunto:</span> {aviso.asunto}</p>
            <pre className="whitespace-pre-wrap px-3 py-2 font-sans text-sm text-gray-800">{aviso.cuerpo}</pre>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href={aviso.mailto} className={estiloBoton}>Abrir en el correo</a>
            <button type="button" className={estiloBotonSecundario} onClick={copiarCorreos}>
              {copiado ? 'Correos copiados' : 'Copiar correos'}
            </button>
            <span className="text-xs text-gray-500">Se abre tu programa de correo con los visitantes en copia oculta (CCO).</span>
          </div>
        </>
      )}
    </section>
  );
}
