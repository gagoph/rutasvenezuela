'use client';

import clsx from 'clsx';
import { ShieldCheck } from 'lucide-react';
import { numero } from '@/lib/formato';

/** Índice de seguridad percibida 1–5 con escudos azules (distinto de las estrellas). */
export function IndiceSeguridad({ valor, mostrarValor, tamano = 16, className }) {
    const llenos = Math.round(valor);
    return (<span className={clsx('inline-flex items-center gap-1.5', className)} role="img" aria-label={`Seguridad percibida ${numero(valor, 1)} de 5`}>
      <span className="inline-flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (<ShieldCheck key={n} size={tamano} strokeWidth={1.75} className={n <= llenos ? 'fill-secundario-100 text-secundario-700' : 'text-borde-fuerte'}/>))}
      </span>
      {mostrarValor && <span className="text-cuerpo font-medium tabular-nums text-texto">{numero(valor, 1)}</span>}
    </span>);
}
