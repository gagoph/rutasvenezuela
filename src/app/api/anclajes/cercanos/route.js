// Autor: Samuel Sangroni (C.I. 30.849.206) — REQ-CON-05: Visor RA por proximidad 3D (V-10)
import { responderBloque2 } from '@/modulos/territorio/errores';
import { exigirSesion } from '@/modulos/territorio/permisos';
import { obtenerReferenciasVisor, buscarAnclajesCercanos } from '@/modulos/realidad-aumentada/visor';

export function GET(request) {
  return responderBloque2(async () => {
    await exigirSesion();
    const params = request.nextUrl.searchParams;
    if (params.get('modo') === 'referencias') {
      return obtenerReferenciasVisor();
    }
    return buscarAnclajesCercanos(params);
  });
}