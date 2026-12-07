'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-05: registrar el paso por un hito. Sin fecha, la visita es ahora.
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import { ahoraLocal, unir } from './formato';

const claveHito = (h) => unir(h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito);

export default function FormVisita({ hitoInicial = '', onGuardado, onCancelar }) {
  const hitos = useOpciones('hitos_todos');
  const [datos, setDatos] = useState({ hito: hitoInicial ?? '', fecha: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    const [nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito] = datos.hito.split('|');
    setEnviando(true);
    const r = await llamar('/api/visitas', 'POST', {
      hito: { nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito },
      fecha: datos.fecha || undefined,
    });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(r.datos);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo etiqueta="Hito">
        <select className={estiloInput} value={datos.hito} onChange={cambiar('hito')} required>
          <option value="">Seleccione un hito…</option>
          {hitos.map((h) => (
            <option key={claveHito(h)} value={claveHito(h)}>
              {h.nombre_hito} — {h.nombre_parroquia}, {h.nombre_municipio} ({h.nombre_estado})
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Fecha y hora de la visita (opcional)" ayuda="Si la dejas vacía, se registra la fecha y hora actuales.">
        <input type="datetime-local" className={estiloInput} value={datos.fecha} max={ahoraLocal()}
          onChange={cambiar('fecha')} />
      </Campo>

      <Aviso>{error}</Aviso>

      <div className="flex justify-end gap-2">
        <button type="button" className={estiloBotonSecundario} onClick={onCancelar}>Cancelar</button>
        <button type="submit" className={estiloBoton} disabled={enviando}>
          {enviando ? 'Guardando…' : 'Registrar visita'}
        </button>
      </div>
    </form>
  );
}
