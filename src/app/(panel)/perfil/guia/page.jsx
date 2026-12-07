// Responsable: Héctor Gago (C.I. 31.065.384)
// G-01 Mi perfil de guía (REQ-CRUD-09): sus datos, idiomas y especialidades, las rutas a las que
// está adscrito (agregar y quitar) y cambiar contraseña. Solo el guía; los demás van a /perfil.
import { redirect } from 'next/navigation';
import { leerSesion } from '@/lib/sesion';
import MiPerfil from '@/modulos/perfil/componentes/MiPerfil';

export default async function PaginaPerfilGuia() {
  const sesion = await leerSesion();
  if (sesion?.rol !== 'guia') redirect('/perfil');
  return <MiPerfil rol="guia" />;
}
