// Responsable: Héctor Gago (C.I. 31.065.384) — V-12 Hoja de ruta personalizada (REQ-REP-05)
// Solo la ve el visitante: tiene sus datos personales y sus credenciales (el administrador tampoco).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import HojaDeRuta from '@/modulos/reportes/componentes/HojaDeRuta';

export default async function PaginaHojaDeRuta() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para ver su hoja de ruta.</Aviso>;
  if (sesion.rol !== 'visitante') {
    return <Aviso tipo="info">La hoja de ruta personalizada solo la ve el visitante: tiene sus datos personales y sus credenciales.</Aviso>;
  }
  return <HojaDeRuta />;
}
