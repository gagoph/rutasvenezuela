// Autor: Andrés Castellanos — CRUD-06: rutas (GET listar con filtros, POST crear fija o dinámica)
import { ErrorApi, responder, cuerpo } from '@/lib/api';
import { listarRutas, crearRuta } from '@/modulos/rutas/consultas';
import { exigirSesion, llaveVisitante } from '@/modulos/rutas/permisos';

export function GET(request) {
  return responder(() => listarRutas(request.nextUrl.searchParams));
}

export async function POST(request) {
  return responder(async () => {
    const sesion = await exigirSesion();
    const datos = await cuerpo(request);
    if (sesion.rol === 'visitante') {
      if (datos.tipo === 'fija') throw new ErrorApi('Un visitante solo puede crear rutas dinámicas', 403);
      const creador = await llaveVisitante(sesion);
      return crearRuta({ ...datos, tipo: 'dinamica', creador });
    }
    if (sesion.rol === 'institucion') {
      if (datos.tipo === 'dinamica') throw new ErrorApi('Una institución solo puede crear rutas fijas', 403);
      return crearRuta({ ...datos, tipo: 'fija' });
    }
    if (sesion.rol === 'administrador') {
      return crearRuta(datos);
    }
    throw new ErrorApi('Solo las instituciones, los visitantes y el administrador pueden crear rutas', 403);
  }, 201);
}
