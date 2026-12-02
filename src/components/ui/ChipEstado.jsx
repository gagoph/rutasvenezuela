'use client';

import clsx from 'clsx';
import { clasesChip } from '@/lib/estados';

/** Chip de estado: el color sale siempre de lib/estados.ts, nunca se elige a mano. */
export function ChipEstado({ estado, children, className }) {
    return (<span className={clsx('inline-flex h-6 items-center rounded-full px-2.5 text-ayuda font-medium whitespace-nowrap', clasesChip(estado), className)}>
      {children ?? estado}
    </span>);
}
