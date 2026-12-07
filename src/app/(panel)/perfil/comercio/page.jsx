// Responsable: Héctor Gago (C.I. 31.065.384)
// C-01 Mi comercio (REQ-CRUD-10): el mismo formulario de comercio de A-01 (ubicación en su tramo y
// horarios incluidos) y cambiar contraseña. Solo el comercio; los demás van a /perfil.
import { redirect } from 'next/navigation';
import { leerSesion } from '@/lib/sesion';
import MiPerfil from '@/modulos/perfil/componentes/MiPerfil';

export default async function PaginaPerfilComercio() {
  const sesion = await leerSesion();
  if (sesion?.rol !== 'comercio') redirect('/perfil');
  return <MiPerfil rol="comercio" />;
}
