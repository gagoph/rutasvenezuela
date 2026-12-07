'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-09 Reportar incidencia: el formulario y, al enviarlo, el número de reporte registrado.
// hitoInicial (?hito= desde la ficha de hito, V-03) deja ese hito ya elegido.
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { estiloBotonSecundario } from '@/components/ui/Formulario';
import FormIncidencia from './FormIncidencia';
import { ESTADO, SEVERIDAD, fechaCorta, numeroReporte } from './formato';

export default function ReportarIncidencia({ esInstitucion, hitoInicial = null }) {
  const [registrada, setRegistrada] = useState(null);

  if (registrada) {
    return (
      <div className="max-w-3xl space-y-4">
        <Aviso tipo="ok">
          Reporte N.º {numeroReporte(registrada.num_reporte)} registrado.
          Estado: {ESTADO[registrada.estado].texto.toUpperCase()}
          {registrada.estado === 'preliminar' && ', hasta que una institución lo confirme'}.
        </Aviso>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 rounded border border-gray-200 bg-white p-4 text-sm">
          <dt className="text-gray-500">Afecta a</dt><dd>{registrada.afecta}</dd>
          <dt className="text-gray-500">Severidad</dt><dd>{SEVERIDAD[registrada.severidad]}</dd>
          <dt className="text-gray-500">Resolución estimada</dt><dd>{fechaCorta(registrada.fecha_limite)}</dd>
        </dl>
        <button type="button" className={estiloBotonSecundario} onClick={() => setRegistrada(null)}>
          Reportar otra incidencia
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <FormIncidencia esInstitucion={esInstitucion} hitoInicial={hitoInicial} onRegistrado={setRegistrada} />
    </div>
  );
}
