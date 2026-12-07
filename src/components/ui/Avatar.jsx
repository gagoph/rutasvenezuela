'use client';

const PARTICULAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y']);
export function iniciales(nombre) {
    return nombre
        .replace(/[,.]/g, '')
        .split(/\s+/)
        .filter((p) => p && !PARTICULAS.has(p.toLowerCase()))
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');
}
export function Avatar({ nombre, tamano = 28 }) {
    return (<span aria-hidden style={{ width: tamano, height: tamano }} className="grid shrink-0 place-items-center rounded-full bg-primario-100 text-ayuda font-semibold text-primario-800">
      {iniciales(nombre)}
    </span>);
}
