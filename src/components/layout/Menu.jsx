'use client';

import clsx from 'clsx';
import { Building2, Compass, LayoutGrid, LogIn, ShieldCheck, Store, Table2, UserRound, } from 'lucide-react';
import { Enlace } from '@/components/ui/Enlace';
import { fecha } from '@/lib/formato';
import { HOY } from '@/datos-ejemplo/incidencias';
import { GRUPO_COMPARTIDAS, menuDelActor } from '@/components/layout/registro';
import { usePantallaActual } from '@/components/layout/usePantallaActual';

const ICONO = {
    Acceso: LogIn,
    Visitante: Compass,
    Guía: UserRound,
    Comercio: Store,
    Institución: Building2,
    Administrador: ShieldCheck,
    'Patrón CRUD': Table2,
    [GRUPO_COMPARTIDAS]: LayoutGrid,
};
/**
 * Menú lateral generado desde el registro de pantallas (components/layout/registro.js).
 * actor: rol de la sesión (visitante, guia, comercio, institucion o administrador); solo se
 * muestran las pantallas que ese actor puede usar.
 */
export function Menu({ actor }) {
    const actual = usePantallaActual();
    const grupos = menuDelActor(actor);
    return (<aside className="sticky top-0 flex h-screen w-72 shrink-0 flex-col border-r border-borde bg-superficie">
      <div className="border-b border-borde px-5 py-4">
        <p className="text-campo font-semibold tracking-tight text-primario-800">RutasVenezuela</p>
        <p className="text-ayuda text-texto-suave">Rutas turísticas y culturales</p>
      </div>

      <nav aria-label="Índice de pantallas" className="flex-1 overflow-y-auto px-3 py-4">
        {grupos.map(({ grupo: rol, items }) => {
            const Icono = ICONO[rol];
            return (<section key={rol} className="mb-5">
              <h2 className="mb-1 flex items-center gap-2 px-2 text-ayuda font-semibold uppercase tracking-wider text-texto-suave">
                <Icono size={14} strokeWidth={1.75} aria-hidden/>
                {rol}
                <span className="font-normal tabular-nums">· {items.length}</span>
              </h2>
              <ul>
                {items.map((p) => {
                    const activa = actual === p;
                    return (<li key={`${p.rol}-${p.enlace ?? p.ruta}`}>
                      <Enlace href={p.enlace ?? p.ruta} aria-current={activa ? 'page' : undefined} className={clsx('flex items-baseline gap-2 rounded-suave px-2 py-1.5 transition-colors', activa
                            ? 'bg-primario-100 text-primario-900'
                            : 'text-texto hover:bg-fondo')}>
                        <span className={clsx('w-14 shrink-0 font-mono text-ayuda', activa ? 'font-semibold text-primario-800' : 'text-texto-suave')}>
                          {p.codigo}
                        </span>
                        <span className="min-w-0 text-cuerpo leading-snug">
                          {p.titulo}
                        </span>
                      </Enlace>
                    </li>);
                })}
              </ul>
            </section>);
        })}
      </nav>

      <p className="border-t border-borde px-5 py-3 text-ayuda text-texto-suave">
        Fecha del mockup: <span className="tabular-nums">{fecha(HOY)}</span>
      </p>
    </aside>);
}
