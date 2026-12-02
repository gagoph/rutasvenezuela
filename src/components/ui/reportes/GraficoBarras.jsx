'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useModoCaptura } from '@/lib/useParametro';
import { numero } from '@/lib/formato';

/** Colores de series desde los tokens (docs/02_diseno.md). */
export const COLOR = { primario: '#1f6f50', secundario: '#1c7fa6', acento: '#c8893a', gris: '#8a867f', rojo: '#a3261b', bajo: '#7ba3b8' };
const EJE = { fontSize: 12, fill: '#6b6760' };
/** Barras con recharts: ejes y cuadrícula suaves, cifras venezolanas, leyenda solo con más de una serie. Sin animación en ?captura=1. */
export function GraficoBarras({ datos, categoria, series, apilado, horizontal, alto = 260 }) {
    const captura = useModoCaptura();
    return (<div style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: horizontal ? 24 : 0 }}>
          <CartesianGrid stroke="#e7e1d7" strokeDasharray="3 3" vertical={horizontal} horizontal={!horizontal}/>
          {horizontal ? (<>
              <XAxis type="number" tick={EJE} axisLine={false} tickLine={false} tickFormatter={(v) => numero(v)}/>
              <YAxis type="category" dataKey={categoria} tick={EJE} axisLine={false} tickLine={false} width={96}/>
            </>) : (<>
              <XAxis dataKey={categoria} tick={EJE} axisLine={{ stroke: '#cfc7ba' }} tickLine={false}/>
              <YAxis tick={EJE} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={(v) => numero(v)}/>
            </>)}
          <Tooltip cursor={{ fill: 'rgba(31,111,80,0.06)' }} formatter={(v) => numero(Number(v))}/>
          {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }}/>}
          {series.map((s) => (<Bar key={s.clave} dataKey={s.clave} name={s.nombre} fill={s.color} stackId={apilado ? 'a' : undefined} isAnimationActive={!captura} radius={apilado ? 0 : [3, 3, 0, 0]} maxBarSize={48}/>))}
        </BarChart>
      </ResponsiveContainer>
    </div>);
}
