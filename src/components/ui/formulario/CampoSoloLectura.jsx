'use client';

import { Lock } from 'lucide-react';

/** Valor calculado o asignado por el sistema: gris, con candado, no editable. */
export function CampoSoloLectura({ etiqueta, valor, ayuda, mono }) {
    return (<div className="min-w-0">
      <p className="mb-1.5 text-cuerpo font-medium text-texto">{etiqueta}</p>
      <div className={`flex h-10 items-center justify-between gap-2 rounded-suave border border-borde bg-gris-fondo/70 px-3 text-campo text-texto-suave ${mono ? 'font-mono tracking-tight' : ''}`} aria-readonly>
        <span className="truncate">{valor}</span>
        <Lock size={14} strokeWidth={1.75} className="shrink-0" aria-label="Solo lectura"/>
      </div>
      {ayuda && <p className="mt-1.5 text-ayuda text-texto-suave">{ayuda}</p>}
    </div>);
}
