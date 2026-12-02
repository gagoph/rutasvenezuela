// Responsable: Héctor Gago
// Layout del panel: menú lateral, barra superior con el usuario y encabezado de cada pantalla.
// Pendiente: verificación de sesión (rama hector/conexion-y-login).
import { Suspense } from 'react';
import { Shell } from '@/components/layout/Shell';

// Las pantallas leen la URL (?tab=, ?form=…), así que se generan en cada visita.
export const dynamic = 'force-dynamic';

export default function PanelLayout({ children }) {
  return (
    <Suspense fallback={null}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
