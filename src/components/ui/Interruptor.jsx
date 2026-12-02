'use client';

import clsx from 'clsx';

/** Interruptor (switch) con etiqueta; p. ej. "Libre acceso". */
export function Interruptor({ etiqueta, activo, onChange, ayuda }) {
    return (<div className="flex items-start gap-3">
      <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} onClick={() => onChange?.(!activo)} className={clsx('relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors', activo ? 'bg-primario' : 'bg-borde-fuerte')}>
        <span className={clsx('absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-tarjeta transition-transform', activo && 'translate-x-5')}/>
      </button>
      <div>
        <p className="text-campo font-medium text-texto">{etiqueta}</p>
        {ayuda && <p className="text-ayuda text-texto-suave">{ayuda}</p>}
      </div>
    </div>);
}
