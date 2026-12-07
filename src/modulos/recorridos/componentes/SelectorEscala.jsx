'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Escala de 1 a 5 que se puede pulsar: estrellas para la calificación y escudos para la
// seguridad percibida (los mismos íconos y colores que CalificacionEstrellas e IndiceSeguridad de Andrés).
// Se usa en V-06 (evaluar) y en V-13 (editar). Es un grupo de opciones: también funciona con el teclado.
import clsx from 'clsx';
import { ShieldCheck, Star } from 'lucide-react';

const TIPOS = {
  estrellas: {
    Icono: Star, lleno: 'fill-acento text-acento',
    textos: ['Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente'],
  },
  escudos: {
    Icono: ShieldCheck, lleno: 'fill-secundario-100 text-secundario-700',
    textos: ['Muy insegura', 'Insegura', 'Normal', 'Segura', 'Muy segura'],
  },
};

export default function SelectorEscala({ tipo, etiqueta, valor, onChange }) {
  const { Icono, lleno, textos } = TIPOS[tipo];
  return (
    <div>
      <span id={`escala-${tipo}`} className="mb-1 block text-sm font-medium text-gray-700">{etiqueta}</span>
      <div role="radiogroup" aria-labelledby={`escala-${tipo}`} className="flex items-center gap-3">
        <span className="inline-flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={valor === n}
              aria-label={`${n} de 5: ${textos[n - 1]}`} onClick={() => onChange(n)}
              className="rounded p-0.5 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <Icono size={28} strokeWidth={1.75} className={clsx(n <= valor ? lleno : 'text-borde-fuerte')} />
            </button>
          ))}
        </span>
        <span className="text-sm text-gray-700">{valor ? `${valor} de 5 · ${textos[valor - 1]}` : 'Sin elegir'}</span>
      </div>
    </div>
  );
}
