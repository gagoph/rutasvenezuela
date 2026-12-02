'use client';

import clsx from 'clsx';
import { Star } from 'lucide-react';
import { numero } from '@/lib/formato';

/** Calificación 1–5 con estrellas ocre. Distinta del índice de seguridad (escudos azules). */
export function CalificacionEstrellas({ valor, mostrarValor, tamano = 16, className }) {
    const llenas = Math.round(valor);
    return (<span className={clsx('inline-flex items-center gap-1.5', className)} role="img" aria-label={`Calificación ${numero(valor, 1)} de 5`}>
      <span className="inline-flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (<Star key={n} size={tamano} strokeWidth={1.75} className={n <= llenas ? 'fill-acento text-acento' : 'text-borde-fuerte'}/>))}
      </span>
      {mostrarValor && <span className="text-cuerpo font-medium tabular-nums text-texto">{numero(valor, 1)}</span>}
    </span>);
}
