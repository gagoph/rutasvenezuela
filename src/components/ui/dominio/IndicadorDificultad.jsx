'use client';

import clsx from 'clsx';
import { Mountain } from 'lucide-react';

/** Dificultad 1–5 con iconos de montaña. */
export function IndicadorDificultad({ nivel, className }) {
    return (<span className={clsx('inline-flex items-center gap-1.5', className)} role="img" aria-label={`Dificultad ${nivel} de 5`}>
      <span className="inline-flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (<Mountain key={n} size={15} strokeWidth={1.75} className={n <= nivel ? 'fill-primario-100 text-primario-700' : 'text-borde-fuerte'}/>))}
      </span>
      <span className="text-cuerpo tabular-nums text-texto-suave">{nivel}/5</span>
    </span>);
}
