'use client';

import clsx from 'clsx';
import { useParametro } from '@/lib/useParametro';

/** Pestañas sincronizadas con ?tab=. */
export function Pestanas({ pestanas, porDefecto, children }) {
    const defecto = porDefecto ?? pestanas[0].id;
    const [leida, setTab] = useParametro('tab', defecto);
    const activa = pestanas.some((p) => p.id === leida) ? leida : defecto;
    return (<div>
      <div role="tablist" className="mb-6 flex gap-1 border-b border-borde">
        {pestanas.map((p) => {
            const seleccionada = p.id === activa;
            return (<button key={p.id} role="tab" type="button" aria-selected={seleccionada} onClick={() => setTab(p.id)} className={clsx('-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-cuerpo font-medium transition-colors', seleccionada
                    ? 'border-primario text-primario-800'
                    : 'border-transparent text-texto-suave hover:text-texto')}>
              {p.etiqueta}
              {p.conteo !== undefined && (<span className="rounded-full bg-gris-fondo px-1.5 text-ayuda tabular-nums text-gris-texto">{p.conteo}</span>)}
            </button>);
        })}
      </div>
      <div role="tabpanel">{children(activa)}</div>
    </div>);
}
