'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283)
// Campos de un tramo (estructura, terreno, longitud, estado, modos permitidos y nodos inicial y final).
// Un nodo se elige entre los existentes o se crea nuevo aquí mismo, porque todo nodo debe pertenecer a un
// tramo (restricción 82). Lo usan el formulario de vía (primer tramo) y el de tramo.
import { Campo, Casillas, estiloInput } from '@/components/ui/Formulario';

export const ESTRUCTURAS = ['a nivel', 'escalinata', 'puente'];
export const MODOS = ['a pie', 'bicicleta', 'transporte público', 'vehículo adaptado'];
export const ESTADOS_TRAMO = ['habilitado', 'cierre total por mantenimiento'];

const nodoVacio = () => ({ modo: 'existente', cod_nodo: '', latitud: '', longitud: '', elevacion: '' });

export const tramoVacio = () => ({
  estructura: 'a nivel', condicion_terreno: '', longitud: '', estado: 'habilitado', modos: [],
  inicio: nodoVacio(), fin: nodoVacio(),
});

// Lo que el formulario guarda -> lo que espera la API
export function tramoAApi(t) {
  const nodo = (n) => (n.modo === 'existente'
    ? { cod_nodo: n.cod_nodo }
    : { latitud: n.latitud, longitud: n.longitud, elevacion: n.elevacion });
  return {
    estructura: t.estructura, condicion_terreno: t.condicion_terreno, longitud: t.longitud, estado: t.estado,
    modos: t.modos, nodo_inicio: nodo(t.inicio), nodo_fin: nodo(t.fin),
  };
}

// Lo que devuelve GET /api/tramos/<vía>/<tramo> -> lo que usa el formulario
export function tramoAFormulario(t) {
  return {
    estructura: t.estructura, condicion_terreno: t.condicion_terreno, longitud: String(Number(t.longitud)),
    estado: t.estado, modos: t.modos,
    inicio: { ...nodoVacio(), cod_nodo: String(t.cod_nodo_inicio) },
    fin: { ...nodoVacio(), cod_nodo: String(t.cod_nodo_fin) },
  };
}

function SelectorNodo({ etiqueta, valor, onChange, nodos }) {
  const cambiar = (campo) => (e) => onChange({ ...valor, [campo]: e.target.value });
  return (
    <fieldset className="space-y-2 rounded border border-gray-200 p-3">
      <legend className="px-1 text-sm font-medium text-gray-700">Nodo {etiqueta}</legend>
      <div className="flex gap-4 text-sm text-gray-800">
        <label className="flex items-center gap-1.5">
          <input type="radio" checked={valor.modo === 'existente'} onChange={() => onChange({ ...valor, modo: 'existente' })} /> Existente
        </label>
        <label className="flex items-center gap-1.5">
          <input type="radio" checked={valor.modo === 'nuevo'} onChange={() => onChange({ ...valor, modo: 'nuevo' })} /> Crear nuevo
        </label>
      </div>
      {valor.modo === 'existente' ? (
        <select className={estiloInput} value={valor.cod_nodo} onChange={cambiar('cod_nodo')} required aria-label={`Nodo ${etiqueta}`}>
          <option value="">— Seleccione —</option>
          {nodos.map((n) => (
            <option key={n.cod_nodo} value={n.cod_nodo}>
              Nodo {n.cod_nodo} ({Number(n.latitud).toFixed(4)}, {Number(n.longitud).toFixed(4)}) · {Number(n.elevacion)} m
            </option>
          ))}
        </select>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <Campo etiqueta="Latitud"><input type="number" step="any" className={estiloInput} value={valor.latitud} onChange={cambiar('latitud')} required /></Campo>
          <Campo etiqueta="Longitud"><input type="number" step="any" className={estiloInput} value={valor.longitud} onChange={cambiar('longitud')} required /></Campo>
          <Campo etiqueta="Elevación (m)"><input type="number" step="any" className={estiloInput} value={valor.elevacion} onChange={cambiar('elevacion')} required /></Campo>
        </div>
      )}
    </fieldset>
  );
}

export default function TramoCampos({ valor, onChange, nodos }) {
  const cambiar = (campo) => (e) => onChange({ ...valor, [campo]: e.target.value });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Estructura">
          <select className={estiloInput} value={valor.estructura} onChange={cambiar('estructura')}>{ESTRUCTURAS.map((e) => <option key={e}>{e}</option>)}</select>
        </Campo>
        <Campo etiqueta="Estado">
          <select className={estiloInput} value={valor.estado} onChange={cambiar('estado')}>{ESTADOS_TRAMO.map((e) => <option key={e}>{e}</option>)}</select>
        </Campo>
        <Campo etiqueta="Condición del terreno">
          <input className={estiloInput} value={valor.condicion_terreno} onChange={cambiar('condicion_terreno')} required maxLength={100} placeholder="asfalto, adoquín, piedra con pendiente…" />
        </Campo>
        <Campo etiqueta="Longitud (m)">
          <input type="number" step="any" min="0.01" className={estiloInput} value={valor.longitud} onChange={cambiar('longitud')} required />
        </Campo>
      </div>
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium text-gray-700">Modos de recorrido permitidos (al menos uno)</legend>
        <Casillas opciones={MODOS} valor={valor.modos} onChange={(modos) => onChange({ ...valor, modos })} />
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectorNodo etiqueta="inicial" valor={valor.inicio} onChange={(inicio) => onChange({ ...valor, inicio })} nodos={nodos} />
        <SelectorNodo etiqueta="final" valor={valor.fin} onChange={(fin) => onChange({ ...valor, fin })} nodos={nodos} />
      </div>
    </div>
  );
}
