// Responsable: Héctor Gago (C.I. 31.065.384) — V-03 Ficha integral de hito (Consulta 1 / REQ-CON-01)
// La ven todos los actores con sesión, también el administrador (es información pública).
// Los botones de la ficha dependen del actor (FichaHito.jsx).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import FichaHito from '@/modulos/consultas/componentes/FichaHito';

export default async function PaginaFichaHito() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para ver la ficha de un hito.</Aviso>;
  return <FichaHito rol={sesion.rol} />;
}
