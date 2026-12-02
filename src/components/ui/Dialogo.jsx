'use client';

import clsx from 'clsx';
import { OctagonAlert, TriangleAlert } from 'lucide-react';

/** Diálogo modal estático (confirmación y bloqueo). Se posiciona dentro del <main> relative. */
export function Dialogo({ titulo, tono = 'peligro', children, botones }) {
    const Icono = tono === 'peligro' ? TriangleAlert : OctagonAlert;
    return (<>
      <div className="absolute inset-0 z-10 bg-texto/40" aria-hidden/>
      <div role="alertdialog" aria-label={titulo} className="absolute inset-x-0 top-40 z-20 mx-auto w-[480px] rounded-tarjeta border border-borde bg-superficie p-6 shadow-panel">
        <div className="flex gap-4">
          <span className={clsx('grid size-10 shrink-0 place-items-center rounded-full', tono === 'peligro' ? 'bg-rojo-fondo text-rojo-texto' : 'bg-ambar-fondo text-ambar-texto')}>
            <Icono size={20} strokeWidth={1.75} aria-hidden/>
          </span>
          <div className="min-w-0">
            <h2 className="text-seccion text-texto">{titulo}</h2>
            <div className="mt-2 text-cuerpo text-texto-suave">{children}</div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">{botones}</div>
      </div>
    </>);
}
