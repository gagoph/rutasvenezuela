'use client';

import { Chip } from '@/components/ui/Chip';
import { usePantallaActual } from '@/components/layout/usePantallaActual';

/** Código (mono), título, rol que la usa y chips de requisitos. Aparece en las 64 capturas. */
export function EncabezadoPantalla() {
    const pantalla = usePantallaActual();
    if (!pantalla)
        return null;
    return (<header className="mb-8 border-b border-borde pb-6">
      <div className="flex items-center gap-3">
        <Chip tono="primario" mono className="h-7 text-cuerpo font-semibold">
          {pantalla.codigo}
        </Chip>
        <p className="text-cuerpo text-texto-suave">
          Rol: <span className="font-medium text-texto">{pantalla.usadaPor ?? pantalla.rol}</span>
        </p>
      </div>
      <h1 className="mt-3 text-pantalla tracking-tight text-texto text-balance">{pantalla.titulo}</h1>
      {pantalla.requisitos.length > 0 && (<ul className="mt-4 flex flex-wrap gap-2" aria-label="Requisitos del ERS que cubre la pantalla">
          {pantalla.requisitos.map((r) => (<li key={r}>
              <Chip mono={r.startsWith('REQ-')}>{r}</Chip>
            </li>))}
        </ul>)}
    </header>);
}
