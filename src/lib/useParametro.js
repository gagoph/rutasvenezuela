'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * Lee/escribe un parámetro de la URL (?tab=, ?paso=, ?form=…) con valor por defecto.
 * `setValor(null)` o el valor por defecto quitan el parámetro. Conserva el resto de parámetros
 * (incluido ?captura=1) y reemplaza la entrada del historial en lugar de apilar una nueva.
 */
export function useParametro(nombre, valorPorDefecto) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const valor = params.get(nombre) ?? valorPorDefecto;

  const setValor = useCallback(
    (nuevo) => {
      const siguiente = new URLSearchParams(params.toString());
      if (nuevo === null || nuevo === valorPorDefecto) siguiente.delete(nombre);
      else siguiente.set(nombre, nuevo);
      const query = siguiente.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [nombre, valorPorDefecto, params, pathname, router],
  );

  return [valor, setValor];
}

/** ¿Está activo el modo de captura (?captura=1)? */
export function useModoCaptura() {
  const params = useSearchParams();
  return params.get('captura') === '1';
}
