'use client';

import { X } from 'lucide-react';
import { useParametro } from '@/lib/useParametro';

/**
 * Panel de alta/edición que se abre a la derecha según ?form=nuevo|editar.
 * Va posicionado dentro del <main> (relative) para que la captura de página completa lo incluya entero.
 */
export function PanelLateral({ titulo, children }) {
    const [form, setForm] = useParametro('form', '');
    if (form !== 'nuevo' && form !== 'editar')
        return null;
    return (<>
      <div className="absolute inset-0 z-10 bg-texto/25" onClick={() => setForm(null)} aria-hidden/>
      <aside role="dialog" aria-label={titulo(form)} className="absolute right-0 top-0 z-20 min-h-full w-[640px] max-w-full border-l border-borde bg-superficie shadow-panel">
        <div className="flex items-center justify-between border-b border-borde px-6 py-4">
          <h2 className="text-seccion text-texto">{titulo(form)}</h2>
          <button type="button" onClick={() => setForm(null)} aria-label="Cerrar panel" className="grid size-8 place-items-center rounded-suave text-texto-suave transition-colors hover:bg-fondo hover:text-texto">
            <X size={18} strokeWidth={1.75}/>
          </button>
        </div>
        <div className="p-6">{children(form)}</div>
      </aside>
    </>);
}
