// Responsable: Héctor Gago (C.I. 31.065.384) — G-02 Reporte de desempeño y contrataciones del guía (REQ-REP-04)
// Lo ven el guía (solo el suyo) y el administrador (elige el guía). Los demás actores no.
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import DesempenoGuia from '@/modulos/reportes/componentes/DesempenoGuia';

export default async function PaginaDesempenoGuia() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para ver este reporte.</Aviso>;
  if (sesion.rol !== 'guia' && sesion.rol !== 'administrador') {
    return <Aviso tipo="info">El reporte de desempeño y contrataciones solo lo ven el guía y el administrador.</Aviso>;
  }
  return <DesempenoGuia esAdministrador={sesion.rol === 'administrador'} />;
}
