'use client';

import clsx from 'clsx';

export function Tarjeta({ titulo, descripcion, acciones, children, className, sinRelleno }) {
    return (<section className={clsx('rounded-tarjeta border border-borde bg-superficie shadow-tarjeta', className)}>
      {(titulo || acciones) && (<div className="flex items-start justify-between gap-4 border-b border-borde px-6 py-4">
          <div>
            {titulo && <h2 className="text-seccion text-texto">{titulo}</h2>}
            {descripcion && <p className="mt-0.5 text-cuerpo text-texto-suave">{descripcion}</p>}
          </div>
          {acciones}
        </div>)}
      <div className={sinRelleno ? '' : 'p-6'}>{children}</div>
    </section>);
}
