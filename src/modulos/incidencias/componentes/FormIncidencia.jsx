'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-09 Reportar incidencia (CRUD-13). Formulario que comparten visitantes, guías e instituciones.
// Lo afectado es exactamente un hito o un tramo (R19). Si reporta un visitante o un guía, la
// incidencia queda preliminar hasta que una institución la confirme (R21); si reporta una
// institución, nace activa. Lo guarda fn_registrar_incidencia (07, paso 7).
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import { SEVERIDAD } from './formato';

// Fecha y hora local para un <input type="datetime-local"> (AAAA-MM-DDTHH:MM)
function ahoraLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const claveHito = (h) => [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito].join('|');
const claveTramo = (t) => `${t.cod_via}|${t.num_tramo}`;

export default function FormIncidencia({ esInstitucion = false, hitoInicial = '', onRegistrado, onCancelar }) {
  const hitos = useOpciones('hitos_todos');
  const tramos = useOpciones('tramos');
  const [datos, setDatos] = useState({
    afecta: 'hito', hito: hitoInicial ?? '', tramo: '', fecha_hora_deteccion: '', fecha_estimada_resolucion: '',
    severidad: 'medio', narrativa: '',
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  // La hora actual se pone al abrir el formulario (en el navegador, no en el servidor)
  useEffect(() => {
    setDatos((d) => (d.fecha_hora_deteccion ? d : { ...d, fecha_hora_deteccion: ahoraLocal() }));
  }, []);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    const cuerpo = {
      afecta: datos.afecta,
      fecha_hora_deteccion: datos.fecha_hora_deteccion,
      fecha_estimada_resolucion: datos.fecha_estimada_resolucion,
      severidad: datos.severidad,
      narrativa: datos.narrativa,
    };
    if (datos.afecta === 'hito') {
      const [estado_hito, municipio_hito, parroquia_hito, nombre_hito] = datos.hito ? datos.hito.split('|') : [];
      Object.assign(cuerpo, { estado_hito, municipio_hito, parroquia_hito, nombre_hito });
    } else {
      const [cod_via, num_tramo] = datos.tramo ? datos.tramo.split('|') : [];
      Object.assign(cuerpo, { cod_via, num_tramo });
    }
    setEnviando(true);
    const r = await llamar('/api/incidencias', 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onRegistrado(r.datos);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {!esInstitucion && (
        <Aviso tipo="info">Tu reporte quedará en estado PRELIMINAR hasta que una institución lo confirme.</Aviso>
      )}
      {esInstitucion && (
        <Aviso tipo="info">Las incidencias que registra una institución nacen ACTIVAS.</Aviso>
      )}

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium text-gray-700">¿Qué está afectado? (exactamente uno)</legend>
        <div className="flex gap-6 text-sm text-gray-800">
          <label className="flex items-center gap-1.5">
            <input type="radio" name="afecta" value="hito" checked={datos.afecta === 'hito'} onChange={cambiar('afecta')} />
            Un hito
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" name="afecta" value="tramo" checked={datos.afecta === 'tramo'} onChange={cambiar('afecta')} />
            Un tramo de vía
          </label>
        </div>
        {datos.afecta === 'hito' ? (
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
        ) : (
          <Campo etiqueta="Vía › Tramo">
            <select className={estiloInput} value={datos.tramo} onChange={cambiar('tramo')} required>
              <option value="">Seleccione un tramo…</option>
              {tramos.map((t) => (
                <option key={claveTramo(t)} value={claveTramo(t)}>
                  {t.via_nombre ?? `Vía ${t.cod_via}`} › Tramo {t.num_tramo}
                  {t.estado !== 'habilitado' ? ` (${t.estado})` : ''}
                </option>
              ))}
            </select>
          </Campo>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Campo etiqueta="Fecha y hora de detección" ayuda="No puede ser futura.">
          <input type="datetime-local" className={estiloInput} value={datos.fecha_hora_deteccion}
            onChange={cambiar('fecha_hora_deteccion')} required />
        </Campo>
        <Campo etiqueta="Fecha estimada de resolución" ayuda="No anterior al día de detección (R17).">
          <input type="date" className={estiloInput} value={datos.fecha_estimada_resolucion}
            min={datos.fecha_hora_deteccion.slice(0, 10) || undefined}
            onChange={cambiar('fecha_estimada_resolucion')} required />
        </Campo>
        <Campo etiqueta={esInstitucion ? 'Severidad' : 'Severidad propuesta'}>
          <select className={estiloInput} value={datos.severidad} onChange={cambiar('severidad')}>
            {Object.entries(SEVERIDAD).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
          </select>
        </Campo>
      </div>

      <Campo etiqueta="Narrativa del evento">
        <textarea className={estiloInput} rows={4} maxLength={2000} value={datos.narrativa}
          onChange={cambiar('narrativa')} placeholder="Describe qué ocurrió y cómo afecta a los visitantes…" required />
      </Campo>

      <Aviso>{error}</Aviso>

      <div className="flex justify-end gap-2">
        {onCancelar && <button type="button" className={estiloBotonSecundario} onClick={onCancelar}>Cancelar</button>}
        <button type="submit" className={estiloBoton} disabled={enviando}>
          {enviando ? 'Enviando…' : 'Registrar incidencia'}
        </button>
      </div>
    </form>
  );
}
