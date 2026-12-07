// Autor: Samuel Sangroni (C.I. 30.849.206)
// Codifica y decodifica claves compuestas en base64url seguro para UTF-8 (acentos, paréntesis, barras).

export function codificarClave(partes) {
  const bytes = new TextEncoder().encode(JSON.stringify(partes));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodificarClave(id, longitudEsperada) {
  try {
    const limpio = decodeURIComponent(String(id));
    const base64 = limpio.replace(/-/g, '+').replace(/_/g, '/');
    const relleno = base64.length % 4 ? '='.repeat(4 - (base64.length % 4)) : '';
    const bin = atob(base64 + relleno);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const partes = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(partes)) return null;
    if (longitudEsperada && partes.length !== longitudEsperada) return null;
    return partes;
  } catch {
    return null;
  }
}