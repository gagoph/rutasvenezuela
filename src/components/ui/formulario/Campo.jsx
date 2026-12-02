'use client';

import clsx from 'clsx';
import { CircleAlert } from 'lucide-react';
import { cloneElement, isValidElement, useId } from 'react';

export function Campo({ etiqueta, obligatorio, ayuda, error, grupo, className, children }) {
    const id = useId();
    const idAyuda = `${id}-ayuda`;
    const idError = `${id}-error`;
    const describe = [ayuda ? idAyuda : null, error ? idError : null].filter(Boolean).join(' ') || undefined;
    const control = !grupo && isValidElement(children)
        ? cloneElement(children, {
            id,
            'aria-describedby': describe,
            invalido: Boolean(error) || undefined,
        })
        : children;
    const textoEtiqueta = (<>
      {etiqueta}
      {obligatorio && (<span className="ml-0.5 text-rojo-texto" aria-hidden>
          *
        </span>)}
      {obligatorio && <span className="sr-only"> (obligatorio)</span>}
    </>);
    return (<div className={clsx('min-w-0', className)} {...(grupo ? { role: 'group', 'aria-labelledby': `${id}-et` } : {})}>
      {grupo ? (<p id={`${id}-et`} className="mb-1.5 text-cuerpo font-medium text-texto">
          {textoEtiqueta}
        </p>) : (<label htmlFor={id} className="mb-1.5 block text-cuerpo font-medium text-texto">
          {textoEtiqueta}
        </label>)}
      {control}
      {ayuda && (<p id={idAyuda} className="mt-1.5 text-ayuda text-texto-suave">
          {ayuda}
        </p>)}
      {error && (<p id={idError} role="alert" className="mt-1.5 flex items-start gap-1.5 text-ayuda font-medium text-rojo-texto">
          <CircleAlert size={14} strokeWidth={1.75} className="mt-px shrink-0" aria-hidden/>
          {error}
        </p>)}
    </div>);
}
