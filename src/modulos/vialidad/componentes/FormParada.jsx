'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283) — formulario de parada de transporte (CRUD-07)
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, Casillas, estiloInput, estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';

const MODALIDADES = ['metro', 'autobús urbano', 'embarcadero', 'transporte por cable'];
const ACCESIBILIDAD = ['nula', 'parcial', 'total'];
const DISPONIBILIDAD = ['activa', 'en mantenimiento', 'fuera de servicio'];
const EQUIPAMIENTO = ['techo o marquesina', 'iluminación nocturna', 'taquilla física', 'vigilancia permanente',
  'estacionamiento de transferencia', 'módulo para bicicletas'];

const VACIA = {
  cod_terminal: '', nombre: '', modalidad: 'autobús urbano', tarifa_basica: '0', nivel_accesibilidad: 'parcial',
  latitud: '', longitud: '', elevacion: '', hora_apertura: '06:00', hora_cierre: '20:00',
  estado_disponibilidad: 'activa', frecuencia_promedio: '10', aforo_maximo: '30', tramo: '', distancia_inicio: '0',
  equipamiento: [], hitos_cercanos: [],
};

// La API devuelve la parada con cod_via y num_tramo; el formulario los junta en un solo <select>
export function paradaAFormulario(p) {
  return { ...VACIA, ...p, tramo: `${p.cod_via}|${p.num_tramo}`,
    hitos_cercanos: p.hitos_cercanos.map((h) => JSON.stringify(h)) };
}

export default function FormParada({ inicial, onGuardado, onCancelar }) {
  const editando = Boolean(inicial);
  const [f, setF] = useState(inicial ?? VACIA);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const tramos = useOpciones('tramos');
  const hitos = useOpciones('hitos_todos');
  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    const [cod_via, num_tramo] = f.tramo.split('|');
    if (!f.tramo) { setError('Seleccione el tramo de vía donde se encuentra la parada'); setEnviando(false); return; }
    const cuerpo = { ...f, cod_via, num_tramo, hitos_cercanos: f.hitos_cercanos.map((h) => JSON.parse(h)) };
    const r = await llamar(editando ? `/api/paradas/${encodeURIComponent(f.cod_terminal)}` : '/api/paradas',
      editando ? 'PUT' : 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Parada actualizada' : 'Parada creada');
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Código oficial de terminal" ayuda={editando ? 'No se puede cambiar' : 'Ej.: MET-CAPITOLIO'}>
          <input className={estiloInput} value={f.cod_terminal} onChange={cambiar('cod_terminal')} disabled={editando} required maxLength={20} />
        </Campo>
        <Campo etiqueta="Nombre descriptivo">
          <input className={estiloInput} value={f.nombre} onChange={cambiar('nombre')} required maxLength={150} />
        </Campo>
        <Campo etiqueta="Modalidad">
          <select className={estiloInput} value={f.modalidad} onChange={cambiar('modalidad')}>{MODALIDADES.map((m) => <option key={m}>{m}</option>)}</select>
        </Campo>
        <Campo etiqueta="Tarifa básica (Bs.)">
          <input type="number" step="0.01" min="0" className={estiloInput} value={f.tarifa_basica} onChange={cambiar('tarifa_basica')} required />
        </Campo>
        <Campo etiqueta="Nivel de accesibilidad">
          <select className={estiloInput} value={f.nivel_accesibilidad} onChange={cambiar('nivel_accesibilidad')}>{ACCESIBILIDAD.map((m) => <option key={m}>{m}</option>)}</select>
        </Campo>
        <Campo etiqueta="Estado de disponibilidad" ayuda="No puede estar activa si su tramo tiene cierre total por mantenimiento">
          <select className={estiloInput} value={f.estado_disponibilidad} onChange={cambiar('estado_disponibilidad')}>{DISPONIBILIDAD.map((m) => <option key={m}>{m}</option>)}</select>
        </Campo>
        <Campo etiqueta="Latitud"><input type="number" step="any" className={estiloInput} value={f.latitud} onChange={cambiar('latitud')} required /></Campo>
        <Campo etiqueta="Longitud"><input type="number" step="any" className={estiloInput} value={f.longitud} onChange={cambiar('longitud')} required /></Campo>
        <Campo etiqueta="Elevación (m s. n. m.)"><input type="number" step="any" className={estiloInput} value={f.elevacion} onChange={cambiar('elevacion')} required /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Apertura"><input type="time" className={estiloInput} value={f.hora_apertura} onChange={cambiar('hora_apertura')} required /></Campo>
          <Campo etiqueta="Cierre"><input type="time" className={estiloInput} value={f.hora_cierre} onChange={cambiar('hora_cierre')} required /></Campo>
        </div>
        <Campo etiqueta="Frecuencia promedio (min)"><input type="number" min="1" className={estiloInput} value={f.frecuencia_promedio} onChange={cambiar('frecuencia_promedio')} required /></Campo>
        <Campo etiqueta="Aforo máximo (personas)"><input type="number" min="1" className={estiloInput} value={f.aforo_maximo} onChange={cambiar('aforo_maximo')} required /></Campo>
        <Campo etiqueta="Tramo de vía donde se encuentra" className="sm:col-span-2">
          <select className={estiloInput} value={f.tramo} onChange={cambiar('tramo')} required>
            <option value="">— Seleccione —</option>
            {tramos.map((t) => (
              <option key={`${t.cod_via}|${t.num_tramo}`} value={`${t.cod_via}|${t.num_tramo}`}>
                Vía {t.cod_via}{t.via_nombre ? ` · ${t.via_nombre}` : ''} · tramo {t.num_tramo} ({Number(t.longitud)} m){t.estado !== 'habilitado' ? ' · CERRADO' : ''}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Distancia desde el inicio del tramo (m)" ayuda="Entre 0 y la longitud del tramo">
          <input type="number" step="any" min="0" className={estiloInput} value={f.distancia_inicio} onChange={cambiar('distancia_inicio')} required />
        </Campo>
      </div>

      <fieldset className="space-y-1">
        <legend className="text-sm font-medium text-gray-700">Equipamiento urbano</legend>
        <Casillas opciones={EQUIPAMIENTO} valor={f.equipamiento} onChange={(v) => setF({ ...f, equipamiento: v })} />
      </fieldset>

      <Campo etiqueta="Hitos cercanos" ayuda="Mantenga Ctrl (o ⌘) para elegir varios">
        <select multiple size={5} className={estiloInput} value={f.hitos_cercanos}
          onChange={(e) => setF({ ...f, hitos_cercanos: [...e.target.selectedOptions].map((o) => o.value) })}>
          {hitos.map((h) => {
            const v = JSON.stringify(h);
            return <option key={v} value={v}>{h.nombre_hito} — {h.nombre_parroquia}, {h.nombre_municipio} ({h.nombre_estado})</option>;
          })}
        </select>
      </Campo>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>
        <button type="submit" disabled={enviando} className={estiloBoton}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}
