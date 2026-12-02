// Autor: Héctor Gago — ruta de prueba: confirma que la app llega a la base.
// Abrir http://localhost:3000/api/salud
import { consultar } from '@/lib/db';

export async function GET() {
  try {
    const [fila] = await consultar(
      'SELECT now() AS hora, current_user AS usuario, current_setting(\'search_path\') AS esquema',
    );
    return Response.json({ ok: true, ...fila });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}
