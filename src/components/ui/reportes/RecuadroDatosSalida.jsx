'use client';

import { ChevronDown, ListChecks } from 'lucide-react';

/** Recuadro plegable, abierto por defecto, con cada dato de salida del reporte y su definición. */
export function RecuadroDatosSalida({ campos, abierto = true }) {
    return (<details open={abierto} className="group rounded-tarjeta border border-secundario-200 bg-secundario-50/50">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
        <ListChecks size={18} strokeWidth={1.75} className="text-secundario-700" aria-hidden/>
        <span className="text-campo font-semibold text-secundario-900">Datos de salida</span>
        <span className="text-cuerpo text-texto-suave">Qué datos genera este reporte</span>
        <ChevronDown size={18} strokeWidth={1.75} className="ml-auto text-texto-suave transition-transform group-open:rotate-180" aria-hidden/>
      </summary>
      <dl className="grid grid-cols-[220px_1fr] border-t border-secundario-200 bg-superficie text-cuerpo">
        {campos.map((c) => (<div key={c.campo} className="col-span-2 grid grid-cols-subgrid border-b border-borde px-5 py-2.5 last:border-b-0">
            <dt className="font-medium text-texto">{c.campo}</dt>
            <dd className="text-texto-suave">{c.definicion}</dd>
          </div>))}
      </dl>
    </details>);
}
