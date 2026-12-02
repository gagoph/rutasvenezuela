'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * Link de Next.js que también acepta enlaces que solo cambian la URL actual
 * ("?form=nuevo", "?tab=tramos", o "?" para quitar los parámetros).
 */
export function Enlace({ href, ...resto }) {
  const pathname = usePathname();
  let destino = href;
  if (typeof href === 'string' && href.startsWith('?')) {
    destino = href === '?' ? pathname : `${pathname}${href}`;
  }
  return <Link href={destino} {...resto} />;
}
