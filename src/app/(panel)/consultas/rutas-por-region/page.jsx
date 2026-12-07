// Responsable: Héctor Gago (C.I. 31.065.384) — V-01 Explorar rutas (Consulta 2 / REQ-CON-02)
// Rutas por región y categoría. La ven todos los actores con sesión, también el administrador.
// Es la pantalla a la que entra el visitante después de iniciar sesión (lib/sesion.js)
// y después de registrarse (P-02 manda ?bienvenida=1 para mostrar el aviso).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import ExplorarRutas from '@/modulos/consultas/componentes/ExplorarRutas';

export default async function PaginaExplorarRutas({ searchParams }) {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para explorar las rutas.</Aviso>;
  const { bienvenida } = await searchParams;
  if (!bienvenida || sesion.rol !== 'visitante') return <ExplorarRutas />;
  return (
    <div className="space-y-4">
      <Aviso tipo="ok">¡Bienvenido(a), {sesion.nombre}! Tu cuenta de visitante quedó creada.</Aviso>
      <ExplorarRutas />
    </div>
  );
}
