// Autor: Andrés Castellanos — piezas para armar formularios con el mismo aspecto en todas las pantallas
export const estiloInput =
  'w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:bg-gray-100';
export const estiloBoton =
  'rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50';
export const estiloBotonSecundario =
  'rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50';
export const estiloBotonPeligro =
  'rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50';

export function Campo({ etiqueta, ayuda, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-gray-700">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-0.5 block text-xs text-gray-500">{ayuda}</span>}
    </label>
  );
}

// Grupo de casillas para elegir varias opciones de una lista corta
export function Casillas({ opciones, valor, onChange }) {
  const alternar = (o) => onChange(valor.includes(o) ? valor.filter((x) => x !== o) : [...valor, o]);
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {opciones.map((o) => (
        <label key={o} className="flex items-center gap-1.5 text-sm text-gray-800">
          <input type="checkbox" checked={valor.includes(o)} onChange={() => alternar(o)} />
          {o}
        </label>
      ))}
    </div>
  );
}
