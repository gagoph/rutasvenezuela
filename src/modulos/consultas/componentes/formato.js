// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: consultas. Textos y claves que comparten la ficha de hito (V-03) y explorar rutas (V-01).

/** Clave de un hito en la URL: "estado|municipio|parroquia|hito" (la misma que usan V-05 y V-09). */
export const claveHito = (h) => [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito].join('|');

/** Separa la clave de un hito. Devuelve null si no tiene sus cuatro partes. */
export function partesHito(clave) {
  const p = (clave ?? '').split('|');
  if (p.length !== 4 || p.some((x) => !x)) return null;
  const [nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito] = p;
  return { nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito };
}

/** "2026-12-17 09:30" → "17/12/2026 09:30"; "2027-01-20" → "20/01/2027". */
export function fechaCorta(iso) {
  if (!iso) return '—';
  const [dia, hora] = iso.split(' ');
  const f = dia.split('-').reverse().join('/');
  return hora ? `${f} ${hora}` : f;
}

/** 4.5 → "4,5"; null → "—". */
export const decimal = (v, d = 1) => (v === null || v === undefined ? '—' : Number(v).toFixed(d).replace('.', ','));

/** 150 → "2 h 30 min"; 60 → "1 h"; 45 → "45 min". */
export function duracion(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Estado operativo del hito → estado de lib/estados.js que da el color del chip. */
export const ESTADO_OPERATIVO = {
  disponible: 'disponible',
  'en restauración': 'en restauración',
  'clausurado temporalmente': 'clausurado temporalmente',
  'cerrado permanentemente': 'cerrado permanentemente',
};

export const SEVERIDAD = { bajo: 'Baja', medio: 'Media', crítico: 'Crítica' };
export const ESTADO_INCIDENCIA = { preliminar: 'Preliminar (sin confirmar)', activo: 'Activa' };
