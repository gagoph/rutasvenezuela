'use client';

import { Download } from 'lucide-react';
import { Boton } from '@/components/ui/Boton';

/** Hoja estilo A4 (210 mm ≈ 794 px) dentro de la pantalla, con botón "Exportar PDF" decorativo. */
export function HojaImprimible({ titulo, children }) {
    return (<div className="mx-auto w-[794px]">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-cuerpo text-texto-suave">Vista previa de impresión · tamaño A4</p>
        <Boton variante="secundario" icono={Download}>Exportar PDF</Boton>
      </div>
      <article aria-label={titulo} className="min-h-[1123px] border border-borde-fuerte bg-superficie px-14 py-12 shadow-panel">
        {children}
      </article>
    </div>);
}
