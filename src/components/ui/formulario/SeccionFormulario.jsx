'use client';

import clsx from 'clsx';

const COLS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };
export function SeccionFormulario({ titulo, descripcion, columnas = 2, children }) {
    return (<fieldset className="min-w-0 border-0 p-0 [&:not(:first-child)]:mt-8 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-borde [&:not(:first-child)]:pt-6">
      <legend className="float-left mb-4 w-full text-campo font-semibold text-texto">{titulo}</legend>
      {descripcion && <p className="clear-both -mt-2 mb-4 text-cuerpo text-texto-suave">{descripcion}</p>}
      <div className={clsx('clear-both grid gap-x-5 gap-y-5', COLS[columnas])}>{children}</div>
    </fieldset>);
}
