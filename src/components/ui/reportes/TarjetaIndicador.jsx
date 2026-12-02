'use client';

import clsx from 'clsx';

/** Etiqueta + cifra grande + variación o nota. */
export function TarjetaIndicador({ etiqueta, cifra, nota, icono: Icono, alerta }) {
    return (<div className="rounded-tarjeta border border-borde bg-superficie p-4 shadow-tarjeta">
      <div className="flex items-start justify-between gap-2">
        <p className="text-cuerpo text-texto-suave">{etiqueta}</p>
        {Icono && <Icono size={16} strokeWidth={1.75} className="shrink-0 text-texto-suave" aria-hidden/>}
      </div>
      <p className={clsx('mt-1 text-cifra tabular-nums', alerta ? 'text-rojo-texto' : 'text-texto')}>{cifra}</p>
      {nota && <p className="mt-0.5 text-ayuda text-texto-suave">{nota}</p>}
    </div>);
}
