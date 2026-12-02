'use client';

import clsx from 'clsx';

export const CLASES_CONTROL = 'h-10 w-full rounded-suave border bg-superficie px-3 text-campo text-texto placeholder:text-texto-suave/70 transition-colors hover:border-texto-suave focus:border-secundario-600 focus:outline-none focus:ring-2 focus:ring-secundario-600/25';
export function Entrada({ invalido, mono, sufijo, extremo, className, ...resto }) {
    return (<div className="relative">
      <input aria-invalid={invalido || undefined} className={clsx(CLASES_CONTROL, invalido ? 'border-rojo-texto' : 'border-borde-fuerte', mono && 'font-mono tracking-tight', (sufijo || extremo) && 'pr-14', className)} {...resto}/>
      {sufijo && (<span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-cuerpo text-texto-suave">{sufijo}</span>)}
      {extremo && <span className="absolute inset-y-0 right-1 flex items-center">{extremo}</span>}
    </div>);
}
