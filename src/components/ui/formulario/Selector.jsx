'use client';

import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import { CLASES_CONTROL } from '@/components/ui/formulario/Entrada';

export function Selector({ opciones, invalido, marcador, className, ...resto }) {
    return (<div className="relative">
      <select aria-invalid={invalido || undefined} className={clsx(CLASES_CONTROL, 'appearance-none pr-9', invalido ? 'border-rojo-texto' : 'border-borde-fuerte', className)} {...resto}>
        {marcador && <option value="">{marcador}</option>}
        {opciones.map((o) => {
            const { valor, etiqueta } = typeof o === 'string' ? { valor: o, etiqueta: o } : o;
            return (<option key={valor} value={valor}>
              {etiqueta}
            </option>);
        })}
      </select>
      <ChevronDown size={16} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-texto-suave"/>
    </div>);
}
