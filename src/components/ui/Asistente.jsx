'use client';

import clsx from 'clsx';
import { Check } from 'lucide-react';
import { useParametro } from '@/lib/useParametro';
import { Boton } from '@/components/ui/Boton';

/** Asistente por pasos sincronizado con ?paso=1|2|3. */
export function Asistente({ pasos, etiquetaFinal, children }) {
    const [leido] = useParametro('paso', '1');
    const paso = Math.min(pasos.length, Math.max(1, Number(leido) || 1));
    const ultimo = paso === pasos.length;
    return (<div>
      <ol className="mb-8 flex items-center" aria-label="Pasos">
        {pasos.map((p, i) => {
            const n = i + 1;
            const hecho = n < paso;
            const actual = n === paso;
            return (<li key={p.etiqueta} className={clsx('flex items-center', i < pasos.length - 1 && 'flex-1')} aria-current={actual ? 'step' : undefined}>
              <span className={clsx('grid size-9 place-items-center rounded-full border text-cuerpo font-semibold tabular-nums', hecho && 'border-primario bg-primario text-white', actual && 'border-primario bg-primario-50 text-primario-800', !hecho && !actual && 'border-borde-fuerte bg-superficie text-texto-suave')}>
                {hecho ? <Check size={16} strokeWidth={2.25}/> : n}
              </span>
              <span className={clsx('ml-3 text-cuerpo font-medium', actual ? 'text-texto' : 'text-texto-suave')}>{p.etiqueta}</span>
              {i < pasos.length - 1 && <span aria-hidden className={clsx('mx-4 h-px flex-1', hecho ? 'bg-primario' : 'bg-borde-fuerte')}/>}
            </li>);
        })}
      </ol>

      {children(paso)}

      <div className="mt-8 flex justify-between border-t border-borde pt-5">
        {paso > 1 ? <Boton variante="secundario" to={`?paso=${paso - 1}`}>Atrás</Boton> : <span />}
        {ultimo ? <Boton>{etiquetaFinal}</Boton> : <Boton to={`?paso=${paso + 1}`}>Continuar</Boton>}
      </div>
    </div>);
}
