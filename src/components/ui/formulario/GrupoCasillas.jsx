'use client';

import { Check } from 'lucide-react';
import { useState } from 'react';
import { Campo } from '@/components/ui/formulario/Campo';

/** Grupo de casillas (modos permitidos, equipamiento). */
export function GrupoCasillas({ etiqueta, opciones, marcadas, obligatorio, ayuda, columnas = 3 }) {
    const [sel, setSel] = useState(marcadas);
    const alternar = (o) => setSel((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]));
    return (<Campo etiqueta={etiqueta} obligatorio={obligatorio} ayuda={ayuda} grupo>
      <div className={`grid gap-x-4 gap-y-2 ${columnas === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {opciones.map((o) => {
            const on = sel.includes(o);
            return (<label key={o} className="flex cursor-pointer items-center gap-2 text-cuerpo">
              <input type="checkbox" checked={on} onChange={() => alternar(o)} className="peer sr-only"/>
              <span className={`grid size-5 shrink-0 place-items-center rounded-[5px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-secundario-600/40 ${on ? 'border-primario bg-primario text-white' : 'border-borde-fuerte bg-superficie'}`}>
                {on && <Check size={13} strokeWidth={3}/>}
              </span>
              {o}
            </label>);
        })}
      </div>
    </Campo>);
}
