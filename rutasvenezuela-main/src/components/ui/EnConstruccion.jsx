// Marcador temporal para las páginas que aún no están hechas.
export default function EnConstruccion({ titulo, requisitos, dueno }) {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-gray-600">En construcción</p>
      {requisitos && <p className="mt-1 text-sm text-gray-500">Requisitos: {requisitos}</p>}
      <p className="mt-1 text-sm text-gray-500">Responsable: {dueno}</p>
    </div>
  );
}
