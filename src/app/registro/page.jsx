// Responsable: Héctor Gago (C.I. 31.065.384)
// P-02 Registro de visitante (REQ-CRUD-08). Pantalla pública, fuera del panel: es para quien
// todavía no tiene cuenta. Si ya hay sesión, entra directo a la pantalla de su actor.
import { redirect } from 'next/navigation';
import { DESTINO, leerSesion } from '@/lib/sesion';
import FormularioRegistro from '@/modulos/registro/componentes/FormularioRegistro';

export const dynamic = 'force-dynamic';

export default async function Pagina() {
  const sesion = await leerSesion();
  if (sesion) redirect(DESTINO[sesion.rol]);
  return <FormularioRegistro />;
}
