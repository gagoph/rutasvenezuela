'use client';

import { BatteryFull, Signal, Wifi } from 'lucide-react';

/** Marco de teléfono de 390 × 844 px con barra de estado (V-10, GC-02). */
export function MarcoTelefono({ children, hora = '14:32' }) {
    return (<div data-marco-telefono className="relative mx-auto flex h-[844px] w-[390px] flex-col overflow-hidden rounded-[44px] border-[8px] border-texto bg-superficie shadow-panel">
      <div className="z-30 flex h-10 shrink-0 items-center justify-between bg-texto/90 px-7 text-ayuda font-semibold tabular-nums text-white">
        <span>{hora}</span>
        <span aria-hidden className="h-5 w-24 rounded-full bg-black"/>
        <span className="flex items-center gap-1.5"><Signal size={13} strokeWidth={2} aria-hidden/><Wifi size={13} strokeWidth={2} aria-hidden/><BatteryFull size={16} strokeWidth={1.75} aria-hidden/></span>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
    </div>);
}
