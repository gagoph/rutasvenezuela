// Responsable: Héctor Gago (C.I. 31.065.384) — V-05 Mis recorridos y visitas (CRUD-14)
// Solo el visitante: son sus datos personales (ni el administrador los ve).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import MisRecorridos from '@/modulos/recorridos/componentes/MisRecorridos';

export default async function PaginaRecorridos({ searchParams }) {
  const sesion = await leerSesion();
  if (sesion?.rol !== 'visitante') {
    return <Aviso>Solo el visitante puede ver y registrar sus recorridos y visitas.</Aviso>;
  }
  const { hito } = await searchParams; // desde la ficha de hito (V-03): abre "Registrar visita"
  return <MisRecorridos hitoInicial={hito ?? null} />;
}
