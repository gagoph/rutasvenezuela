// Responsable: Andrés Castellanos — CRUD-06: crear una ruta fija (institución/admin) o dinámica (visitante)
import Aviso from '@/components/ui/Aviso';
import EditorRuta from '@/modulos/rutas/componentes/EditorRuta';
import { leerSesion } from '@/lib/sesion';

export default async function PaginaNuevaRuta() {
  const sesion = await leerSesion();
  if (!sesion) {
    return <Aviso>Debe iniciar sesión para crear una ruta.</Aviso>;
  }
  if (!['visitante', 'institucion', 'administrador'].includes(sesion.rol)) {
    return (
      <Aviso tipo="info">
        Solo las instituciones (rutas fijas), los visitantes (rutas dinámicas) y el administrador pueden crear rutas.
      </Aviso>
    );
  }

  const esVisitante = sesion.rol === 'visitante';
  return (
    <div className="space-y-4">
      <h2 className="text-seccion text-texto">{esVisitante ? 'Nueva ruta dinámica' : 'Nueva ruta fija'}</h2>
      <EditorRuta tipoInicial={esVisitante ? 'dinamica' : 'fija'} />
    </div>
  );
}
