'use client';

import { Route } from 'lucide-react';
import { useModoCaptura } from '@/lib/useParametro';
import { EncabezadoPantalla } from '@/components/layout/EncabezadoPantalla';
import { Menu } from '@/components/layout/Menu';
import { UsuarioConectado } from '@/components/layout/UsuarioConectado';
import { usePantallaActual } from '@/components/layout/usePantallaActual';

/**
 * Marco de todas las pantallas: menú lateral (oculto con ?captura=1), barra superior con el
 * usuario conectado y <main data-pantalla> con el encabezado de la pantalla.
 * usuario: { nombre, rol, actor } del actor con sesión (lo pasa app/(panel)/layout.jsx);
 * `actor` (visitante, guia…) decide qué pantallas muestra el menú.
 */
export function Shell({ usuario, children }) {
  const captura = useModoCaptura();
  const pantalla = usePantallaActual();

  return (
    <div className="flex min-h-screen">
      {!captura && <Menu actor={usuario?.actor} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b border-borde bg-superficie px-10">
          {captura ? (
            <p className="flex items-center gap-2 text-cuerpo font-semibold tracking-tight text-primario-800">
              <span className="grid size-6 place-items-center rounded-md bg-primario text-white">
                <Route size={14} strokeWidth={1.75} aria-hidden />
              </span>
              RutasVenezuela
            </p>
          ) : (
            <span />
          )}
          <UsuarioConectado usuario={usuario} ocultarSalir={captura} />
        </div>

        <main data-pantalla={pantalla?.codigo} className="relative flex-1 px-10 pb-16 pt-8">
          <div className="mx-auto w-full max-w-[1120px]">
            <EncabezadoPantalla />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
