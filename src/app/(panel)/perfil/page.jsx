// Responsable: Héctor Gago (C.I. 31.065.384)
// V-11 Mi perfil (REQ-CRUD-08) del visitante; también lo usa la institución (REQ-CRUD-11).
// Es la entrada de "Mi perfil" para todos: el guía va a G-01 (/perfil/guia) y el comercio a
// C-01 (/perfil/comercio). El administrador no tiene perfil propio: gestiona los actores en A-01.
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import MiPerfil from '@/modulos/perfil/componentes/MiPerfil';

export default async function PaginaPerfil() {
  const sesion = await leerSesion();
  if (!sesion) redirect('/login');
  if (sesion.rol === 'guia') redirect('/perfil/guia');
  if (sesion.rol === 'comercio') redirect('/perfil/comercio');
  if (sesion.rol === 'administrador') {
    return (
      <Aviso tipo="info">
        El administrador no tiene perfil propio. Los datos de visitantes, guías, comercios e instituciones
        se gestionan en <Link href="/visitantes" className="font-medium underline">Gestión de actores (A-01)</Link>.
      </Aviso>
    );
  }
  return <MiPerfil rol={sesion.rol} />;
}
