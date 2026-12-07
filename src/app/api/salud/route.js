// Autor: Héctor Gago — ruta de prueba: confirma que la app llega a la base.
// Abrir http://localhost:3000/api/salud
// conectado_como: usuario de la conexión (app_rutas). rol_en_uso: rol aplicado con SET LOCAL ROLE.
import { consultar } from '@/lib/db';

export async function GET() {
  try {
    const [fila] = await consultar(
      'SELECT now() AS hora, session_user AS conectado_como, current_user AS rol_en_uso, current_setting(\'search_path\') AS esquema',
    );
    return Response.json({ ok: true, ...fila });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}
