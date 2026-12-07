// Responsable: Héctor Gago (C.I. 31.065.384)
// Layout del panel: menú lateral, barra superior con el usuario y encabezado de cada pantalla.
// Todas las pantallas del panel exigen sesión: sin sesión se va a /login (P-01).
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Shell } from '@/components/layout/Shell';
import { NOMBRE_ROL, leerSesion } from '@/lib/sesion';

// Las pantallas leen la URL (?tab=, ?form=…) y la cookie de sesión, así que se generan en cada visita.
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }) {
  const sesion = await leerSesion();
  if (!sesion) redirect('/login');

  // Al navegador solo pasa lo que se muestra en pantalla (nombre y actor) y el actor para
  // armar el menú, no la cookie.
  const usuario = { nombre: sesion.nombre, rol: NOMBRE_ROL[sesion.rol], actor: sesion.rol };

  return (
    <Suspense fallback={null}>
      <Shell usuario={usuario}>{children}</Shell>
    </Suspense>
  );
}
