'use client';

import clsx from 'clsx';
import { Enlace } from '@/components/ui/Enlace';

const VARIANTES = {
    primario: 'bg-primario text-white hover:bg-primario-700',
    secundario: 'border border-borde-fuerte bg-superficie text-texto hover:bg-fondo',
    fantasma: 'text-primario-800 hover:bg-primario-50',
    peligro: 'bg-rojo-texto text-white hover:brightness-90',
};
const TAMANOS = {
    md: 'h-10 gap-2 px-4 text-cuerpo',
    sm: 'h-8 gap-1.5 px-3 text-cuerpo',
};
export function Boton({ variante = 'primario', tamano = 'md', icono: Icono, to, children, className, type = 'button', ...resto }) {
    const clases = clsx('inline-flex shrink-0 items-center justify-center rounded-suave font-medium whitespace-nowrap transition-colors active:translate-y-px disabled:pointer-events-none disabled:opacity-50', VARIANTES[variante], TAMANOS[tamano], className);
    const contenido = (<>
      {Icono && <Icono size={16} strokeWidth={1.75} aria-hidden/>}
      {children}
    </>);
    if (to)
        return <Enlace href={to} className={clases}>{contenido}</Enlace>;
    return (<button type={type} className={clases} {...resto}>
      {contenido}
    </button>);
}
