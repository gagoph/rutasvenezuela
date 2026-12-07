// Responsable: Héctor Gago (C.I. 31.065.384) — V-09 Reportar incidencia (CRUD-13)
// Pueden reportar visitantes, guías e instituciones (en la base: EXECUTE de fn_registrar_incidencia).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import { PUEDEN_REPORTAR } from '@/modulos/incidencias/permisos';
import ReportarIncidencia from '@/modulos/incidencias/componentes/ReportarIncidencia';

export default async function PaginaReportarIncidencia({ searchParams }) {
  const sesion = await leerSesion();
  if (!PUEDEN_REPORTAR.includes(sesion?.rol)) {
    return <Aviso>Solo los visitantes, guías e instituciones pueden reportar incidencias.</Aviso>;
  }
  const { hito } = await searchParams; // desde la ficha de hito (V-03): el hito ya elegido
  return <ReportarIncidencia esInstitucion={sesion.rol === 'institucion'} hitoInicial={hito ?? null} />;
}
