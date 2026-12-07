// Responsable: Andrés Castellanos — I-06 Paradas de transporte (CRUD-07)
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import ParadasCliente from '@/modulos/vialidad/componentes/ParadasCliente';

export default async function PaginaParadas() {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para consultar las paradas de transporte.</Aviso>;
  if (!['institucion', 'administrador'].includes(sesion.rol)) {
    return <Aviso tipo="info">Solo las instituciones y el administrador pueden gestionar las paradas de transporte.</Aviso>;
  }
  return <ParadasCliente />;
}
