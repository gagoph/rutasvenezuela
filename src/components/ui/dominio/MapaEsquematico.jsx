'use client';

import { coordenada } from '@/lib/formato';

const ANCHO = 320;
/** Mapa esquemático (SVG con cuadrícula suave, sin teselas reales): un marcador o puntos numerados. */
export function MapaEsquematico({ latitud, longitud, puntos, alto = 170, className }) {
    let xy = [];
    if (puntos && puntos.length) {
        const lats = puntos.map((p) => p.latitud);
        const lons = puntos.map((p) => p.longitud);
        const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
        const pad = 28;
        xy = puntos.map((p) => ({
            p,
            x: pad + ((p.longitud - minLon) / (maxLon - minLon || 1)) * (ANCHO - 2 * pad),
            y: alto - pad - ((p.latitud - minLat) / (maxLat - minLat || 1)) * (alto - 2 * pad),
        }));
    }
    return (<figure className={className} aria-label="Vista esquemática">
      <svg viewBox={`0 0 ${ANCHO} ${alto}`} className="block h-auto w-full rounded-suave border border-borde bg-fondo">
        <defs>
          <pattern id="cuadricula" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e7e1d7" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width={ANCHO} height={alto} fill="url(#cuadricula)"/>
        {!xy.length && (<>
            <path d="M0 120 C70 110 110 70 170 80 S270 60 320 30" fill="none" stroke="#aedaea" strokeWidth="6" strokeLinecap="round"/>
            <path d="M60 170 L110 95 L190 85 L240 0" fill="none" stroke="#cfc7ba" strokeWidth="3"/>
            <g transform={`translate(${ANCHO / 2 - 10} ${alto / 2 - 7})`}>
              <circle r="14" fill="#1f6f50" opacity="0.15"/>
              <circle r="6" fill="#1f6f50" stroke="#fff" strokeWidth="2"/>
            </g>
          </>)}
        {xy.length > 1 && <polyline points={xy.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke="#1c7fa6" strokeWidth="2.5" strokeDasharray="6 4" strokeLinejoin="round"/>}
        {xy.map(({ p, x, y }) => p.tipo === 'hito' ? (<g key={p.n} transform={`translate(${x} ${y})`}>
              <circle r="11" fill="#1f6f50" stroke="#fff" strokeWidth="2"/>
              <text textAnchor="middle" dy="4" fontSize="11" fontWeight="600" fill="#fff">{p.n}</text>
            </g>) : (<g key={p.n} transform={`translate(${x} ${y})`}>
              <rect x="-11" y="-11" width="22" height="22" rx="6" fill="#176888" stroke="#fff" strokeWidth="2"/>
              <text textAnchor="middle" dy="4" fontSize="11" fontWeight="600" fill="#fff">{p.n}</text>
            </g>))}
      </svg>
      {latitud !== undefined && longitud !== undefined && !xy.length && (<figcaption className="mt-1.5 font-mono text-ayuda text-texto-suave">
          {coordenada(latitud)} · {coordenada(longitud)}
        </figcaption>)}
      {xy.length > 0 && (<figcaption className="mt-1.5 flex gap-4 text-ayuda text-texto-suave">
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-primario"/>Hito</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[4px] bg-secundario-700"/>Parada</span>
        </figcaption>)}
    </figure>);
}
