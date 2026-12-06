// Autor: Andrés Castellanos (C.I. 30.990.283)
// La clave de una ruta tiene tres partes (estado, municipio de origen y nombre). En las URLs de las
// pantallas se escribe como un solo texto: "estado|municipio|nombre" con cada parte codificada.

export function claveDeRuta(r) {
  return [r.nombre_estado, r.nombre_municipio, r.nombre_ruta].map(encodeURIComponent).join('|');
}

export function rutaDeClave(clave) {
  const partes = decodeURIComponent(clave).split('|').map((p) => {
    try { return decodeURIComponent(p); } catch { return p; }
  });
  if (partes.length !== 3 || partes.some((p) => !p)) return null;
  const [nombre_estado, nombre_municipio, nombre_ruta] = partes;
  return { nombre_estado, nombre_municipio, nombre_ruta };
}

// En las rutas de API la clave viaja como ?estado=...&municipio=...&nombre=...
export function claveDeParams(sp) {
  return {
    nombre_estado: sp.get('estado'),
    nombre_municipio: sp.get('municipio'),
    nombre_ruta: sp.get('nombre'),
  };
}
