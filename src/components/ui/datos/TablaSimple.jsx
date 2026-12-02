'use client';

import clsx from 'clsx';

/** Tabla compacta sin buscador ni paginación (datos de salida, consultas dentro de pestañas). */
export function TablaSimple({ columnas, filas, idFila }) {
    return (<div className="overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-tarjeta">
      <table className="w-full border-collapse text-cuerpo">
        <thead>
          <tr className="border-b border-borde bg-fondo">
            {columnas.map((c) => (<th key={c.clave} scope="col" className={clsx('px-4 py-2.5 text-ayuda font-semibold text-texto-suave', c.alinear === 'der' ? 'text-right' : 'text-left')}>
                {c.etiqueta}
              </th>))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (<tr key={idFila(f)} className="border-b border-borde last:border-b-0 transition-colors hover:bg-primario-50/50">
              {columnas.map((c) => (<td key={c.clave} className={clsx('px-4 py-2.5 align-middle', c.alinear === 'der' && 'text-right tabular-nums', c.mono && 'font-mono text-ayuda tracking-tight')}>
                  {c.celda(f)}
                </td>))}
            </tr>))}
        </tbody>
      </table>
    </div>);
}
