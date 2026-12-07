'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Barra superior: avatar con iniciales, "Nombre · Actor" y botón "Cerrar sesión".

import clsx from 'clsx';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, UserRound } from 'lucide-react';
import { Boton } from '@/components/ui/Boton';
import { usePantallaActual } from '@/components/layout/usePantallaActual';
import { llamar } from '@/lib/cliente';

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

/**
 * Usuario conectado. Si llega `usuario` ({ nombre, rol }) se muestra el actor con sesión;
 * si no, el usuario de ejemplo de la pantalla (registro.js).
 * ocultarSalir: sin botón "Cerrar sesión" (modo captura, ?captura=1).
 */
export function UsuarioConectado({ usuario, ocultarSalir }) {
    const router = useRouter();
    const pantalla = usePantallaActual();
    const [saliendo, setSaliendo] = useState(false);

    const [nombre, rol] = usuario
        ? [usuario.nombre, usuario.rol]
        : (pantalla?.usuario ?? 'Sin sesión').split(' · ');
    const sinSesion = !usuario && nombre === 'Sin sesión';

    async function salir() {
        setSaliendo(true);
        await llamar('/api/sesion', 'DELETE');
        router.replace('/login');
        router.refresh();
    }

    return (<div className="flex items-center gap-4">
      <div className="flex items-center gap-3" aria-label={`Usuario conectado: ${nombre}${rol ? ` · ${rol}` : ''}`}>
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
      </div>
      {usuario && !ocultarSalir && (<Boton variante="secundario" tamano="sm" icono={LogOut} onClick={salir} disabled={saliendo}>
          {saliendo ? 'Saliendo…' : 'Cerrar sesión'}
        </Boton>)}
    </div>);
}
