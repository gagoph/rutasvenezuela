// Responsable: Héctor Gago (C.I. 31.065.384) — V-06 Evaluar experiencia (CRUD-14)
// ?recorrido=AAAA-MM-DDTHH:MM:SS (inicio de un recorrido completado) o ?visita=AAAA-MM-DDTHH:MM:SS.
// Solo el visitante, con sus propios recorridos y visitas.
import Aviso from '@/components/ui/Aviso';
import { leerSesion } from '@/lib/sesion';
import EvaluarExperiencia from '@/modulos/recorridos/componentes/EvaluarExperiencia';

export default async function PaginaEvaluar({ searchParams }) {
  const sesion = await leerSesion();
  if (sesion?.rol !== 'visitante') {
    return <Aviso>Solo el visitante puede evaluar sus recorridos y visitas.</Aviso>;
  }
  const { recorrido, visita } = await searchParams;
  return <EvaluarExperiencia recorrido={recorrido} visita={visita} />;
}
