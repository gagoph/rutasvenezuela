// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: incidencias. Textos y colores que comparten la bandeja, el detalle y el formulario.

/** N.º de reporte con seis cifras: 12 → "000012". */
export const numeroReporte = (n) => String(n).padStart(6, '0');

/** "2027-02-10" → "10/02/2027"; "2026-11-25 08:00" → "25/11/2026 08:00". */
export function fechaCorta(iso) {
  if (!iso) return '—';
  const [dia, hora] = iso.split(' ');
  const f = dia.split('-').reverse().join('/');
  return hora ? `${f} ${hora}` : f;
}

/** Texto del estado (la incidencia es femenina) y estado de lib/estados.js que da el color. */
export const ESTADO = {
  preliminar: { texto: 'Preliminar', color: 'preliminar' },
  activo: { texto: 'Activa', color: 'crítico' },
  resuelto: { texto: 'Resuelta', color: 'resuelto' },
};

export const SEVERIDAD = { bajo: 'Bajo', medio: 'Medio', crítico: 'Crítico' };
/** Para frases como "severidad crítica". */
export const SEVERIDAD_FEMENINO = { bajo: 'baja', medio: 'media', crítico: 'crítica' };

export const TIPO_REPORTANTE = { visitante: 'Visitante', 'guía': 'Guía', 'institución': 'Institución' };
