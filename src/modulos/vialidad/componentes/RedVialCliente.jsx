'use client';
// Responsable: Andrés Castellanos — CRUD-02: red de vías (vías, tramos y nodos)
import { useState } from 'react';
import PanelVias from '@/modulos/vialidad/componentes/PanelVias';
import PanelTramos from '@/modulos/vialidad/componentes/PanelTramos';
import PanelNodos from '@/modulos/vialidad/componentes/PanelNodos';

const PESTANAS = [
  { id: 'vias', titulo: 'Vías', Panel: PanelVias },
  { id: 'tramos', titulo: 'Tramos', Panel: PanelTramos },
  { id: 'nodos', titulo: 'Nodos', Panel: PanelNodos },
];

export default function RedVialCliente() {
  const [activa, setActiva] = useState('vias');
  const { Panel } = PESTANAS.find((p) => p.id === activa);
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-gray-600">Calles, avenidas, caminerías y puentes divididos en tramos que unen dos nodos con su elevación (CRUD-02).</p>
      </div>
      <div role="tablist" className="flex gap-1 border-b border-gray-200">
        {PESTANAS.map((p) => (
          <button key={p.id} role="tab" aria-selected={activa === p.id} type="button" onClick={() => setActiva(p.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${activa === p.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
            {p.titulo}
          </button>
        ))}
      </div>
      <Panel />
    </div>
  );
}
