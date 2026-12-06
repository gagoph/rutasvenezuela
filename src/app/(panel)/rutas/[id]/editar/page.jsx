'use client';
// Responsable: Andrés Castellanos — CRUD-06: editar una ruta
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import EditorRuta, { rutaAFormulario } from '@/modulos/rutas/componentes/EditorRuta';
import { rutaDeClave } from '@/modulos/rutas/clave';
import { llamar, conParametros } from '@/lib/cliente';

export default function PaginaEditarRuta() {
  const { id } = useParams();
  const clave = rutaDeClave(id);
  const [estado, setEstado] = useState({ cargando: true, inicial: null, error: null });

  useEffect(() => {
    if (!clave) return;
    let activo = true;
    llamar(conParametros('/api/rutas/detalle', { estado: clave.nombre_estado, municipio: clave.nombre_municipio, nombre: clave.nombre_ruta }))
      .then((r) => activo && setEstado(r.ok
        ? { cargando: false, inicial: rutaAFormulario(r.datos), error: null }
        : { cargando: false, inicial: null, error: r.error }));
    return () => { activo = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- "clave" se deriva de "id"

  const error = clave ? estado.error : 'La dirección de la ruta no es válida';
  return (
    <div className="space-y-4">
      <h2 className="text-seccion text-texto">Editar ruta</h2>
      <Aviso>{error}</Aviso>
      {clave && estado.cargando && <p className="text-sm text-gray-500">Cargando…</p>}
      {estado.inicial && <EditorRuta inicial={estado.inicial} />}
    </div>
  );
}
