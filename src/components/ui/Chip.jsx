'use client';

import clsx from 'clsx';

const TONOS = {
    neutro: 'bg-superficie text-texto-suave border-borde',
    primario: 'bg-primario-50 text-primario-800 border-primario-200',
    secundario: 'bg-secundario-50 text-secundario-800 border-secundario-200',
};
/** Chip informativo (no de estado: para estados usa ChipEstado, que toma el color de lib/estados.ts). */
export function Chip({ children, tono = 'neutro', mono, className }) {
    return (<span className={clsx('inline-flex h-6 items-center rounded-full border px-2.5 text-ayuda font-medium whitespace-nowrap', mono && 'font-mono tracking-tight', TONOS[tono], className)}>
      {children}
    </span>);
}
