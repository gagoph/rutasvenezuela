// Responsable: Héctor Gago (C.I. 31.065.384)
// P-01 Inicio de sesión (REQ-CRUD-16). Si ya hay sesión, entra directo a la pantalla del actor.
import { redirect } from 'next/navigation';
import { DESTINO, leerSesion } from '@/lib/sesion';
import FormularioLogin from '@/modulos/actores/componentes/FormularioLogin';

export const dynamic = 'force-dynamic';

export default async function Pagina() {
  const sesion = await leerSesion();
  if (sesion) redirect(DESTINO[sesion.rol]);
  return <FormularioLogin />;
}
