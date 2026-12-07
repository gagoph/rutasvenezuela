// Autor: Héctor Gago (C.I. 31.065.384) — recuadro con título para las partes de "Mi perfil"
export default function Seccion({ titulo, descripcion, children, peligro = false }) {
  return (
    <section className={`rounded-lg border bg-white p-4 ${peligro ? 'border-red-200' : 'border-gray-200'}`}>
      <h2 className={`text-base font-semibold ${peligro ? 'text-red-800' : 'text-gray-900'}`}>{titulo}</h2>
      {descripcion && <p className="mt-1 text-sm text-gray-600">{descripcion}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
