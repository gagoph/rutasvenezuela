// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: recorridos. Textos y ayudas que comparten V-05, V-06 y V-13.

/** "2026-12-06" → "06/12/2026"; "2026-11-15 09:00" → "15/11/2026 09:00". */
export function fechaCorta(iso) {
  if (!iso) return '—';
  const [dia, hora] = iso.split(/[ T]/);
  const f = dia.split('-').reverse().join('/');
  return hora ? `${f} ${hora.slice(0, 5)}` : f;
}

/** Fecha y hora local para el máximo de un <input type="datetime-local"> (nada en el futuro). */
export function ahoraLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Estado del recorrido: texto y estado de lib/estados.js que da el color. */
export const ESTADO_RECORRIDO = {
  'en curso': { texto: 'En curso', color: 'en curso' },
  completado: { texto: 'Completado', color: 'completado' },
};

/** Lista de hitos o rutas en un <select>: los campos de la llave unidos con "|". */
export const unir = (...partes) => partes.join('|');
