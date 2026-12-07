// Responsable: Andrés Castellanos — I-05 Red de vías (CRUD-02)
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import RedVialCliente from '@/modulos/vialidad/componentes/RedVialCliente';

export default async function PaginaRedVial() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para consultar la red vial.</Aviso>;
  if (!['institucion', 'administrador'].includes(sesion.rol)) {
    return <Aviso tipo="info">Solo las instituciones y el administrador pueden gestionar la red vial.</Aviso>;
  }
  return <RedVialCliente />;
}
