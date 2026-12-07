'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Los tres datos que escribe el visitante en una evaluación (CRUD-14): calificación (estrellas),
// índice de seguridad percibida (escudos) y opinión. Los usan V-06 (evaluar) y V-13 (editar).
import { Campo, estiloInput } from '@/components/ui/Formulario';
import SelectorEscala from './SelectorEscala';

export default function CamposEvaluacion({ datos, onChange }) {
  const poner = (campo) => (valor) => onChange({ ...datos, [campo]: valor });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectorEscala tipo="estrellas" etiqueta="Calificación" valor={datos.calificacion} onChange={poner('calificacion')} />
        <SelectorEscala tipo="escudos" etiqueta="Índice de seguridad percibida" valor={datos.indice_seguridad}
          onChange={poner('indice_seguridad')} />
      </div>
      <Campo etiqueta="Opinión">
        <textarea className={estiloInput} rows={5} maxLength={2000} value={datos.opinion} required
          onChange={(e) => poner('opinion')(e.target.value)}
          placeholder="Cuenta cómo fue tu experiencia: señalización, conservación, accesibilidad, seguridad…" />
      </Campo>
    </div>
  );
}

/** Mensaje si falta algo antes de enviar (la base también lo revisa: Restricción 11). */
export function faltaEnEvaluacion(datos) {
  if (!datos.calificacion) return 'Elige una calificación de 1 a 5 estrellas';
  if (!datos.indice_seguridad) return 'Elige un índice de seguridad percibida de 1 a 5';
  if (!datos.opinion.trim()) return 'Escribe tu opinión';
  return null;
}
