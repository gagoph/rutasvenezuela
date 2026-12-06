// Autor: Andrés Castellanos — REQ-CON-08: recomendación inteligente de rutas fijas
// Cuerpo: { minutos, categorias[], hora, fecha?, tipo_documento?, num_documento? }
import { responder, cuerpo } from '@/lib/api';
import { recomendarRutas } from '@/modulos/rutas/consultas';

export async function POST(request) {
  return responder(async () => recomendarRutas(await cuerpo(request)));
}
