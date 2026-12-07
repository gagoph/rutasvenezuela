// Responsable: Andrés Castellanos — I-07 Rutas fijas (CRUD-06)
import Link from 'next/link';
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import ListadoRutas from '@/modulos/rutas/componentes/ListadoRutas';

export default async function PaginaRutas() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para gestionar las rutas.</Aviso>;
  if (!['institucion', 'administrador'].includes(sesion.rol)) {
    return (
      <Aviso tipo="info">
        Solo las instituciones y el administrador pueden gestionar las rutas fijas.
        {sesion.rol === 'visitante' && (
          <>
            {' '}Puedes explorar rutas en{' '}
            <Link href="/consultas/rutas-por-region" className="font-medium underline">Explorar rutas (V-01)</Link>
            {' '}o crear una{' '}
            <Link href="/rutas/nueva" className="font-medium underline">ruta dinámica (V-04)</Link>.
          </>
        )}
      </Aviso>
    );
  }
  return <ListadoRutas />;
}
