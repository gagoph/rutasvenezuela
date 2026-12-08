// Responsable: Héctor Gago (C.I. 31.065.384) — A-01 Gestión de actores (CRUD-08 a 11)
// Las cuatro pestañas de A-01 son solo del administrador: a los demás actores se les muestra
// un aviso en lugar de la tabla y los botones de crear, editar y eliminar.
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';

export default async function SoloAdministrador({ children }) {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para gestionar actores.</Aviso>;
  if (sesion.rol !== 'administrador') {
    return <Aviso tipo="info">Solo el administrador puede gestionar actores (visitantes, guías, comercios e instituciones).</Aviso>;
  }
  return children;
}
