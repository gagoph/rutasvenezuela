'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/components/ui/Boton';
import { Entrada } from '@/components/ui/formulario/Entrada';
import { Selector } from '@/components/ui/formulario/Selector';

/** Tabla editable de varias filas (horarios, accesibilidad, accesos a vías). */
export function FilasRepetibles({ columnas, filasIniciales, etiquetaAgregar = 'Agregar fila', nuevaFila }) {
    const [filas, setFilas] = useState(() => filasIniciales.map((f, i) => ({ ...f, _id: String(i) })));
    const [contador, setContador] = useState(filasIniciales.length);
    const grid = { gridTemplateColumns: `${columnas.map((c) => c.ancho ?? '1fr').join(' ')} 36px` };
    return (<div className="rounded-suave border border-borde">
      <div className="grid gap-3 border-b border-borde bg-fondo px-3 py-2 text-ayuda font-semibold text-texto-suave" style={grid}>
        {columnas.map((c) => (<span key={c.clave}>{c.etiqueta}</span>))}
        <span className="sr-only">Quitar</span>
      </div>

      {filas.length === 0 && <p className="px-3 py-4 text-cuerpo text-texto-suave">Sin filas. Usa “{etiquetaAgregar}”.</p>}

      {filas.map((fila) => (<div key={fila._id} className="grid items-center gap-3 border-b border-borde px-3 py-2 last:border-b-0" style={grid}>
          {columnas.map((c) => c.tipo === 'select' ? (<Selector key={c.clave} aria-label={c.etiqueta} defaultValue={fila[c.clave]} opciones={c.opciones ?? []}/>) : (<Entrada key={c.clave} aria-label={c.etiqueta} defaultValue={fila[c.clave]} mono={c.tipo === 'hora'} inputMode={c.tipo === 'numero' ? 'decimal' : undefined} placeholder={c.tipo === 'hora' ? 'hh:mm' : undefined}/>))}
          <button type="button" aria-label="Quitar fila" onClick={() => setFilas((fs) => fs.filter((f) => f._id !== fila._id))} className="grid size-9 place-items-center rounded-suave text-texto-suave transition-colors hover:bg-rojo-fondo hover:text-rojo-texto">
            <Trash2 size={16} strokeWidth={1.75}/>
          </button>
        </div>))}

      <div className="border-t border-borde px-3 py-2">
        <Boton variante="fantasma" tamano="sm" icono={Plus} onClick={() => {
            setFilas((fs) => [...fs, { ...Object.fromEntries(columnas.map((c) => [c.clave, ''])), ...nuevaFila, _id: `n${contador}` }]);
            setContador((n) => n + 1);
        }}>
          {etiquetaAgregar}
        </Boton>
      </div>
    </div>);
}
