// Responsable: Héctor Gago (C.I. 31.065.384) — I-09 Detalle de incidencia (CRUD-13 y FVA-02)
// Lo ven las instituciones y el administrador; solo una institución puede confirmar, descartar,
// prorrogar, cerrar y ver el aviso por correo. ?aviso=1 resalta el panel del aviso.
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import { PUEDEN_VER_BANDEJA } from '@/modulos/incidencias/permisos';
import DetalleIncidencia from '@/modulos/incidencias/componentes/DetalleIncidencia';

export default async function PaginaDetalleIncidencia({ params, searchParams }) {
  const sesion = await leerSesion();
  if (!PUEDEN_VER_BANDEJA.includes(sesion?.rol)) {
    return <Aviso>Solo las instituciones y el administrador pueden ver el detalle de una incidencia.</Aviso>;
  }
  const { id } = await params;
  const { aviso } = await searchParams;
  return <DetalleIncidencia id={id} esInstitucion={sesion.rol === 'institucion'} abrirAviso={aviso === '1'} />;
}
