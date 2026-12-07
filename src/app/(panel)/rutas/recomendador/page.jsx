// Responsable: Andrés Castellanos — REQ-CON-08: recomendación inteligente de rutas fijas
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import RecomendadorCliente from '@/modulos/rutas/componentes/RecomendadorCliente';

export default async function PaginaRecomendador() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para usar el recomendador de rutas.</Aviso>;
  const volverA = ['institucion', 'administrador'].includes(sesion.rol) ? '/rutas' : '/consultas/rutas-por-region';
  return <RecomendadorCliente volverA={volverA} />;
}
