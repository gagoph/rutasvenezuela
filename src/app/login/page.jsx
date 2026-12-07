// Responsable: Héctor Gago (C.I. 31.065.384)
// P-01 Inicio de sesión (REQ-CRUD-16). Si ya hay sesión, entra directo a la pantalla del actor.
import { redirect } from 'next/navigation';
import { DESTINO, leerSesion } from '@/lib/sesion';
import FormularioLogin from '@/modulos/actores/componentes/FormularioLogin';

export const dynamic = 'force-dynamic';

export default async function Pagina({ searchParams }) {
  const sesion = await leerSesion();
  if (sesion) redirect(DESTINO[sesion.rol]);
  // ?baja=1: viene de "Dar de baja mi cuenta" (V-11)
  const { baja } = await searchParams;
  return <FormularioLogin aviso={baja ? 'Su cuenta fue dada de baja. Gracias por usar RutasVenezuela.' : null} />;
}
