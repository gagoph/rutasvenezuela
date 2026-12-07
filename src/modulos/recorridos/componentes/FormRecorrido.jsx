'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-05: iniciar un recorrido (ahora) o registrar uno que ya se hizo (inicio y fin pasados).
// Solo rutas fijas o rutas dinámicas creadas por el visitante (api/recorridos/rutas).
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import { ahoraLocal, unir } from './formato';

const claveRuta = (r) => unir(r.nombre_estado, r.nombre_municipio, r.nombre_ruta);

export default function FormRecorrido({ onGuardado, onCancelar }) {
  const [rutas, setRutas] = useState([]);
  const [datos, setDatos] = useState({ ruta: '', yaTermino: false, inicio: '', fin: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const maximo = ahoraLocal();

  useEffect(() => {
    llamar('/api/recorridos/rutas').then((r) => (r.ok ? setRutas(r.datos) : setError(r.error)));
  }, []);

  const cambiar = (campo) => (e) =>
    setDatos((d) => ({ ...d, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    const [nombre_estado, nombre_municipio, nombre_ruta] = datos.ruta.split('|');
    const cuerpo = { ruta: { nombre_estado, nombre_municipio, nombre_ruta } };
    if (datos.yaTermino) Object.assign(cuerpo, { inicio: datos.inicio, fin: datos.fin });
    setEnviando(true);
    const r = await llamar('/api/recorridos', 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(r.datos);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo etiqueta="Ruta" ayuda="Rutas fijas y las rutas dinámicas que creaste tú.">
        <select className={estiloInput} value={datos.ruta} onChange={cambiar('ruta')} required>
          <option value="">Seleccione una ruta…</option>
          {rutas.map((r) => (
            <option key={claveRuta(r)} value={claveRuta(r)}>
              {r.nombre_ruta} — {r.nombre_municipio} ({r.nombre_estado}){r.tipo === 'dinámica' ? ' · mi ruta dinámica' : ''}
            </option>
          ))}
        </select>
      </Campo>

      <label className="flex items-center gap-1.5 text-sm text-gray-800">
        <input type="checkbox" checked={datos.yaTermino} onChange={cambiar('yaTermino')} />
        Ya hice este recorrido (registrar inicio y fin)
      </label>

      {datos.yaTermino ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Fecha y hora de inicio">
            <input type="datetime-local" className={estiloInput} value={datos.inicio} max={maximo}
              onChange={cambiar('inicio')} required />
          </Campo>
          <Campo etiqueta="Fecha y hora de fin" ayuda="Posterior al inicio (R25) y no en el futuro.">
            <input type="datetime-local" className={estiloInput} value={datos.fin} max={maximo}
              min={datos.inicio || undefined} onChange={cambiar('fin')} required />
          </Campo>
        </div>
      ) : (
        <p className="text-sm text-gray-600">El recorrido comienza ahora y queda <strong>en curso</strong> hasta que lo finalices.</p>
      )}

      <Aviso>{error}</Aviso>

      <div className="flex justify-end gap-2">
        <button type="button" className={estiloBotonSecundario} onClick={onCancelar}>Cancelar</button>
        <button type="submit" className={estiloBoton} disabled={enviando}>
          {enviando ? 'Guardando…' : datos.yaTermino ? 'Registrar recorrido' : 'Iniciar recorrido'}
        </button>
      </div>
    </form>
  );
}
