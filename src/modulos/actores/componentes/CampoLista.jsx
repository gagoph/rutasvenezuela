'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Varios valores de texto como chips (idiomas, especialidades). Se escribe y se pulsa Enter
// o coma para agregar; ✕ quita. Las sugerencias salen de un <datalist>.
import { useId, useState } from 'react';
import { estiloInput } from '@/components/ui/Formulario';

export default function CampoLista({ etiqueta, valores, onChange, sugerencias = [], ayuda, placeholder = 'Escriba y pulse Enter' }) {
  const [texto, setTexto] = useState('');
  const idLista = useId();

  const agregar = () => {
    const limpio = texto.trim();
    if (limpio && !valores.some((v) => v.toLowerCase() === limpio.toLowerCase())) onChange([...valores, limpio]);
    setTexto('');
  };
  const alTeclear = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); agregar(); } // Enter no envía el formulario
    else if (e.key === 'Backspace' && texto === '' && valores.length > 0) onChange(valores.slice(0, -1));
  };

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-gray-700">{etiqueta}</span>
      <div className="flex flex-wrap gap-1.5 pb-1.5">
        {valores.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-blue-50 py-0.5 pl-2.5 pr-1 text-sm text-blue-800">
            {v}
            <button type="button" aria-label={`Quitar ${v}`} onClick={() => onChange(valores.filter((x) => x !== v))}
              className="rounded-full px-1 hover:bg-blue-100">✕</button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input aria-label={etiqueta} list={idLista} className={estiloInput} value={texto} placeholder={placeholder}
          onChange={(e) => setTexto(e.target.value)} onKeyDown={alTeclear} onBlur={agregar} />
      </div>
      <datalist id={idLista}>
        {sugerencias.filter((s) => !valores.includes(s)).map((s) => <option key={s} value={s} />)}
      </datalist>
      {ayuda && <span className="mt-0.5 block text-xs text-gray-500">{ayuda}</span>}
    </div>
  );
}
