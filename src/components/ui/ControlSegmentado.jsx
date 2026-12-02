'use client';

import clsx from 'clsx';

export function ControlSegmentado({ opciones, valor, onChange, etiqueta, className }) {
    return (<div role="radiogroup" aria-label={etiqueta} className={clsx('grid auto-cols-fr grid-flow-col gap-1 rounded-suave bg-gris-fondo p-1', className)}>
      {opciones.map((o) => {
            const activa = o.valor === valor;
            return (<button key={o.valor} type="button" role="radio" aria-checked={activa} onClick={() => onChange(o.valor)} className={clsx('h-8 rounded-[6px] px-3 text-cuerpo font-medium transition-colors', activa ? 'bg-superficie text-primario-800 shadow-tarjeta' : 'text-texto-suave hover:text-texto')}>
            {o.etiqueta}
          </button>);
        })}
    </div>);
}
