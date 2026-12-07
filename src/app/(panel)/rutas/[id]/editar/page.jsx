// Responsable: Andrés Castellanos — CRUD-06: editar una ruta
import { notFound } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import EditarRutaCliente from '@/modulos/rutas/componentes/EditarRutaCliente';
import { rutaDeClave } from '@/modulos/rutas/clave';
import { obtenerRuta } from '@/modulos/rutas/consultas';
import { puedeGestionarRuta } from '@/modulos/rutas/permisos';
import { leerSesion } from '@/lib/sesion';
import { ErrorApi } from '@/lib/api';

export default async function PaginaEditarRuta({ params }) {
  const { id } = await params;
  const clave = rutaDeClave(id);
  if (!clave) {
    return (
      <div className="space-y-4">
        <h2 className="text-seccion text-texto">Editar ruta</h2>
        <Aviso>La dirección de la ruta no es válida</Aviso>
      </div>
    );
  }

  const sesion = await leerSesion();
  let ruta;
  try {
    ruta = await obtenerRuta(clave);
  } catch (e) {
    if (e instanceof ErrorApi && e.estado === 404) notFound();
    throw e;
  }

  const puede = await puedeGestionarRuta(clave, sesion);
  if (!puede) {
    return (
      <div className="space-y-4">
        <h2 className="text-seccion text-texto">Editar ruta</h2>
        <Aviso tipo="info">
          Solo la institución (para rutas fijas), el visitante creador (para rutas dinámicas) o el administrador pueden editar esta ruta.
        </Aviso>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-seccion text-texto">Editar ruta</h2>
      <EditarRutaCliente ruta={ruta} />
    </div>
  );
}
