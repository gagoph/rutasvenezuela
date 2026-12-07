// Autor: Héctor Gago (C.I. 31.065.384)
// Módulo: reportes de Héctor. Textos que comparten G-02 y V-12.

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "2026-11" → "noviembre de 2026". */
export function nombreMes(mes) {
  if (!mes) return '—';
  const [a, m] = mes.split('-');
  return `${MESES[Number(m) - 1]} de ${a}`;
}

/** "autobús urbano" → "Autobús urbano" (solo la primera letra). */
export const mayuscula = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** 4.5 → "4,50"; null → "—". */
export const decimal = (v, d = 2) => (v === null || v === undefined ? '—' : Number(v).toFixed(d).replace('.', ','));

/** 1234.5 → "1.234,50 Bs."; null → "—". */
export function bolivares(v) {
  if (v === null || v === undefined) return '—';
  const [e, f] = Number(v).toFixed(2).split('.');
  return `${e.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${f} Bs.`;
}

/** "2026-12-17 09:30" → "17/12/2026 09:30". */
export function fechaCorta(iso) {
  if (!iso) return '—';
  const [dia, hora] = iso.split(' ');
  const f = dia.split('-').reverse().join('/');
  return hora ? `${f} ${hora}` : f;
}

/** 150 → "2 h 30 min". */
export function duracion(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
