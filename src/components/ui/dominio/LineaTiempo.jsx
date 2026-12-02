'use client';

import clsx from 'clsx';
import { Landmark } from 'lucide-react';
import { resolverPaso } from '@/datos-ejemplo/derivados';
import { ICONO_PARADA } from '@/components/ui/dominio/iconos';

/** Línea de tiempo vertical (itinerarios, historial de incidencias). */
export function LineaTiempo({ items }) {
    return (<ol className="relative">
      {items.map((it, i) => (<li key={it.id} className={clsx('relative flex gap-4 pb-6 last:pb-0', it.atenuado && 'opacity-45')}>
          {i < items.length - 1 && <span aria-hidden className="absolute bottom-0 left-[17px] top-9 w-px bg-borde-fuerte"/>}
          <span className={clsx('z-[1] grid size-9 shrink-0 place-items-center rounded-full border text-cuerpo font-semibold tabular-nums', it.actual ? 'border-acento bg-acento-50 text-acento-800' : 'border-primario-200 bg-primario-50 text-primario-800')}>
            {it.marcador}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-campo font-medium text-texto">{it.titulo}</p>
              {it.etiquetas}
            </div>
            {it.detalle && <p className="mt-0.5 text-cuerpo text-texto-suave">{it.detalle}</p>}
          </div>
        </li>))}
    </ol>);
}
const ETIQUETA = 'inline-flex h-6 items-center gap-1 rounded-full px-2 text-ayuda font-medium';
/** Itinerario: cada paso es un hito o una parada (icono y etiqueta); el primero es Origen y el último Destino. */
export function LineaTiempoItinerario({ itinerario }) {
    const items = itinerario.map((p, i) => {
        const r = resolverPaso(p);
        const Icono = r.tipo === 'hito' ? Landmark : ICONO_PARADA[r.parada.modalidad];
        return {
            id: String(r.orden),
            marcador: r.orden,
            titulo: r.nombre,
            detalle: r.detalle,
            actual: i === 0,
            etiquetas: (<>
          <span className={clsx(ETIQUETA, r.tipo === 'hito' ? 'bg-primario-50 text-primario-800' : 'bg-secundario-50 text-secundario-800')}>
            <Icono size={13} strokeWidth={1.75} aria-hidden/>
            {r.tipo === 'hito' ? 'Hito' : 'Parada'}
          </span>
          {i === 0 && <span className={clsx(ETIQUETA, 'bg-acento-100 text-acento-800')}>Origen</span>}
          {i === itinerario.length - 1 && <span className={clsx(ETIQUETA, 'bg-gris-fondo text-gris-texto')}>Destino</span>}
        </>),
        };
    });
    return <LineaTiempo items={items}/>;
}
