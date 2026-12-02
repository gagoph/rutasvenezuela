'use client';

import { Download, Info } from 'lucide-react';
import { Selector } from '@/components/ui/formulario/Selector';
import { Boton } from '@/components/ui/Boton';

/** Filtros de un reporte, nota opcional debajo y botón Exportar PDF. */
export function BarraFiltros({ filtros, nota, exportar = true }) {
    return (<section aria-label="Filtros del reporte" className="mb-6 rounded-tarjeta border border-borde bg-superficie p-4 shadow-tarjeta">
      <div className="flex items-end gap-4">
        <div className="grid flex-1 gap-4" style={{ gridTemplateColumns: `repeat(${filtros.length}, minmax(0, 1fr))` }}>
          {filtros.map((f) => (<label key={f.etiqueta} className="block text-ayuda font-medium text-texto-suave">
              {f.etiqueta}
              <Selector className="mt-1 h-9 text-cuerpo font-normal text-texto" defaultValue={f.valor ?? ''} marcador="Todos" opciones={f.opciones}/>
            </label>))}
        </div>
        {exportar && <Boton variante="secundario" icono={Download} className="h-9">Exportar PDF</Boton>}
      </div>
      {nota && <p className="mt-3 flex items-start gap-2 text-ayuda text-texto-suave"><Info size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden/>{nota}</p>}
    </section>);
}
