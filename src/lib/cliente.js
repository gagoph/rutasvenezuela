// Autor: Andrés Castellanos (C.I. 30.990.283)
// Llamadas a la API desde los componentes del navegador. Devuelve { ok, datos, error }:
// los errores de la base (reglas del negocio) llegan ya con su mensaje en español.
export async function llamar(url, metodo = 'GET', cuerpo) {
  try {
    const respuesta = await fetch(url, {
      method: metodo,
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) return { ok: false, datos, error: datos.error || 'No se pudo completar la operación' };
    return { ok: true, datos };
  } catch {
    return { ok: false, datos: null, error: 'No se pudo conectar con el servidor' };
  }
}

// Arma una URL con parámetros, ignorando los vacíos
export function conParametros(base, params) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.set(k, v);
  const q = sp.toString();
  return q ? `${base}?${q}` : base;
}
