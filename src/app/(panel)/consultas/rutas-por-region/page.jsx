// Responsable: Héctor Gago (C.I. 31.065.384) — V-01 Explorar rutas (Consulta 2 / REQ-CON-02)
// Rutas por región y categoría. La ven todos los actores con sesión, también el administrador.
// Es la pantalla a la que entra el visitante después de iniciar sesión (lib/sesion.js).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import ExplorarRutas from '@/modulos/consultas/componentes/ExplorarRutas';

export default async function PaginaExplorarRutas() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para explorar las rutas.</Aviso>;
  return <ExplorarRutas />;
}
