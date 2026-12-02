'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { Campo } from '@/components/ui/formulario/Campo';
import { CLASES_CONTROL } from '@/components/ui/formulario/Entrada';

/** Valores múltiples como chips (especialidades, idiomas, modos permitidos). */
export function CampoChips({ etiqueta, valores, obligatorio, ayuda, sugerencias = [], placeholder = 'Escribe y pulsa Enter' }) {
    const [items, setItems] = useState(valores);
    const [texto, setTexto] = useState('');
    const agregar = (v) => {
        const limpio = v.trim();
        if (limpio && !items.some((i) => i.toLowerCase() === limpio.toLowerCase()))
            setItems([...items, limpio]);
        setTexto('');
    };
    const alTeclear = (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            agregar(texto);
        }
        else if (e.key === 'Backspace' && !texto)
            setItems(items.slice(0, -1));
    };
    const libres = sugerencias.filter((s) => !items.includes(s));
    return (<Campo etiqueta={etiqueta} obligatorio={obligatorio} ayuda={ayuda} grupo>
      <div className={`${CLASES_CONTROL} flex h-auto min-h-10 flex-wrap items-center gap-1.5 border-borde-fuerte py-1.5 focus-within:border-secundario-600 focus-within:ring-2 focus-within:ring-secundario-600/25`}>
        {items.map((i) => (<span key={i} className="inline-flex h-7 items-center gap-1 rounded-full bg-primario-50 pl-2.5 pr-1 text-cuerpo font-medium text-primario-800">
            {i}
            <button type="button" aria-label={`Quitar ${i}`} onClick={() => setItems(items.filter((x) => x !== i))} className="grid size-5 place-items-center rounded-full transition-colors hover:bg-primario-100">
              <X size={12} strokeWidth={2}/>
            </button>
          </span>))}
        <input value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={alTeclear} onBlur={() => agregar(texto)} placeholder={items.length ? '' : placeholder} aria-label={`Agregar a ${etiqueta}`} className="min-w-24 flex-1 bg-transparent text-campo outline-none placeholder:text-texto-suave/70"/>
      </div>
      {libres.length > 0 && (<p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-ayuda text-texto-suave">
          Sugerencias:
          {libres.map((s) => (<button key={s} type="button" onClick={() => agregar(s)} className="rounded-full border border-borde px-2 py-0.5 transition-colors hover:bg-fondo hover:text-texto">
              {s}
            </button>))}
        </p>)}
    </Campo>);
}
