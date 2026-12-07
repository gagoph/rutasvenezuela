// Responsable: Héctor Gago (C.I. 31.065.384) — V-13 Mis evaluaciones (CRUD-14)
// Solo el visitante, con sus propias evaluaciones. Las evaluaciones públicas se ven en el
// detalle de ruta (V-02) y en la ficha de hito (V-03).
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import MisEvaluaciones from '@/modulos/recorridos/componentes/MisEvaluaciones';

export default async function PaginaEvaluaciones() {
  const sesion = await leerSesion();
  if (sesion?.rol !== 'visitante') {
    return <Aviso>Solo el visitante puede ver y editar sus evaluaciones.</Aviso>;
  }
  return <MisEvaluaciones />;
}
