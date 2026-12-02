'use client';

import clsx from 'clsx';
import { UserRound } from 'lucide-react';
import { usePantallaActual } from '@/components/layout/usePantallaActual';

const PARTICULAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y']);
function iniciales(nombre) {
    const palabras = nombre
        .replace(/[,.]/g, '')
        .split(/\s+/)
        .filter((p) => p && !PARTICULAS.has(p.toLowerCase()));
    return palabras
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');
}
/** Usuario conectado de la pantalla actual: avatar con iniciales + "Nombre · Rol". */
export function UsuarioConectado() {
    const pantalla = usePantallaActual();
    const usuario = pantalla?.usuario ?? 'Sin sesión';
    const [nombre, rol] = usuario.split(' · ');
    const sinSesion = usuario === 'Sin sesión';
    return (<div className="flex items-center gap-3" aria-label={`Usuario conectado: ${usuario}`}>
      <span aria-hidden className={clsx('grid size-8 place-items-center rounded-full text-ayuda font-semibold', sinSesion
            ? 'border border-borde-fuerte bg-superficie text-texto-suave'
            : 'bg-primario-100 text-primario-800')}>
        {sinSesion ? <UserRound size={16} strokeWidth={1.75}/> : iniciales(nombre)}
      </span>
      <p className="text-cuerpo leading-tight">
        <span className="font-medium text-texto">{nombre}</span>
        {rol && (<>
            <span className="px-1.5 text-borde-fuerte" aria-hidden>
              ·
            </span>
            <span className="text-texto-suave">{rol}</span>
          </>)}
      </p>
    </div>);
}
