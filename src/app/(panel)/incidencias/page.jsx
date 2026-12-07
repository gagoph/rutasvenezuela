// Responsable: Héctor Gago (C.I. 31.065.384) — I-08 Bandeja de incidencias (CRUD-13)
// La ven las instituciones y el administrador. Un visitante o un guía va directo a reportar (V-09).
import { redirect } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import { PUEDEN_VER_BANDEJA } from '@/modulos/incidencias/permisos';
import BandejaIncidencias from '@/modulos/incidencias/componentes/BandejaIncidencias';

export default async function PaginaIncidencias() {
  const sesion = await leerSesion();
  if (sesion?.rol === 'visitante' || sesion?.rol === 'guia') redirect('/incidencias/reportar');
  if (!PUEDEN_VER_BANDEJA.includes(sesion?.rol)) {
    return <Aviso>Solo las instituciones y el administrador pueden ver la bandeja de incidencias.</Aviso>;
  }
  return <BandejaIncidencias esInstitucion={sesion.rol === 'institucion'} />;
}
