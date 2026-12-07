'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { buscarPantalla } from '@/components/layout/registro';

export function usePantallaActual() {
  const pathname = usePathname();
  const params = useSearchParams();
  return buscarPantalla(pathname, params.get('rol'));
}
