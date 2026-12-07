'use client';
// Autor: Andrés Castellanos — botón con confirmación para eliminar una ruta desde su página de detalle
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { estiloBotonPeligro, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar, conParametros } from '@/lib/cliente';

export default function BotonEliminarRuta({ ruta, destino = '/rutas' }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState(null);

  async function eliminar() {
    const r = await llamar(conParametros('/api/rutas/detalle', {
      estado: ruta.nombre_estado, municipio: ruta.nombre_municipio, nombre: ruta.nombre_ruta }), 'DELETE');
    if (!r.ok) return setError(r.error);
    router.push(destino);
  }

  return (
    <>
      <button type="button" className={estiloBotonPeligro} onClick={() => { setError(null); setAbierto(true); }}>Eliminar</button>
      {abierto && (
        <Modal titulo="Eliminar ruta" onCerrar={() => setAbierto(false)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{error}</Aviso>
            <p className="text-sm">¿Eliminar la ruta <strong>{ruta.nombre_ruta}</strong> ({ruta.nombre_municipio}, {ruta.nombre_estado}) con su itinerario? No se puede si tiene guías adscritos, recorridos o experiencias asociadas.</p>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setAbierto(false)}>Cancelar</button>
              <button type="button" className={estiloBotonPeligro} onClick={eliminar}>Eliminar</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
