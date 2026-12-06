// Autor: Andrés Castellanos — mensaje de éxito o de error (los errores traen el texto de la regla de la base)
export default function Aviso({ tipo = 'error', children }) {
  if (!children) return null;
  const estilos = {
    error: 'border-red-300 bg-red-50 text-red-800',
    ok: 'border-green-300 bg-green-50 text-green-800',
    info: 'border-blue-300 bg-blue-50 text-blue-800',
  };
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded border px-3 py-2 text-sm ${estilos[tipo]}`}>
      {children}
    </div>
  );
}
