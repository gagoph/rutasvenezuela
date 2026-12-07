'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Pantalla común de la gestión de actores (A-01): tabla con paginado, búsqueda y orden
// (TablaDatos de Andrés), botón "Nuevo", modal para crear o editar y modal para eliminar.
// Cada página (visitantes, guías, comercios, instituciones) solo dice qué columnas mostrar,
// qué formulario usar y cómo se arma la URL de un registro. Es el mismo patrón de Paradas.
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { estiloBoton, estiloBotonPeligro, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import PestanasActores from './PestanasActores';

/**
 * props:
 *  descripcion    texto bajo las pestañas
 *  singular       'visitante', 'guía'... (para los títulos y mensajes)
 *  urlApi         '/api/visitantes'
 *  urlRegistro    (fila) => '/api/visitantes/cédula/18456789'
 *  columnas, claveFila, ordenInicial, placeholder   → se pasan a TablaDatos
 *  Formulario     componente con props { inicial, urlRegistro, onGuardado, onCancelar }
 *  nombreFila     (fila) => texto para el diálogo de eliminar
 *  filtros, Filtros   valores de filtros externos y el componente que los dibuja (opcional)
 */
export default function GestionActor({
  descripcion, singular, femenino = false, urlApi, urlRegistro, columnas, claveFila, ordenInicial,
  placeholder, Formulario, nombreFila, filtros = {}, Filtros = null,
}) {
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null); // { tipo: 'nuevo' | 'editar' | 'eliminar', ... }
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const nuevo = femenino ? 'Nueva' : 'Nuevo';

  const guardado = (texto) => { setModal(null); setMensaje(texto); setVersion((v) => v + 1); };

  async function abrirEdicion(fila) {
    setError(null);
    setMensaje(null);
    const r = await llamar(urlRegistro(fila));
    if (!r.ok) return setError(r.error);
    setModal({ tipo: 'editar', registro: r.datos, url: urlRegistro(fila) });
  }

  async function eliminar() {
    const r = await llamar(urlRegistro(modal.fila), 'DELETE');
    if (!r.ok) return setModal({ ...modal, error: r.error });
    guardado(`${singular[0].toUpperCase()}${singular.slice(1)} ${femenino ? 'eliminada' : 'eliminado'}`);
  }

  return (
    <div className="space-y-4">
      <PestanasActores />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">{descripcion}</p>
        <button type="button" className={estiloBoton}
          onClick={() => { setMensaje(null); setError(null); setModal({ tipo: 'nuevo' }); }}>
          {nuevo} {singular}
        </button>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>

      {Filtros}

      <TablaDatos
        url={urlApi} columnas={columnas} version={version} filtros={filtros}
        claveFila={claveFila} ordenInicial={ordenInicial} placeholder={placeholder}
        acciones={(fila) => (
          <div className="flex gap-2">
            <button type="button" className={estiloBotonSecundario} onClick={() => abrirEdicion(fila)}>Editar</button>
            <button type="button" className={estiloBotonPeligro}
              onClick={() => { setMensaje(null); setModal({ tipo: 'eliminar', fila }); }}>Eliminar</button>
          </div>
        )}
      />

      {modal?.tipo === 'nuevo' && (
        <Modal titulo={`${nuevo} ${singular}`} onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <Formulario onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'editar' && (
        <Modal titulo={`Editar ${singular}`} onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <Formulario inicial={modal.registro} urlRegistro={modal.url} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'eliminar' && (
        <Modal titulo={`Eliminar ${singular}`} onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm">
              ¿Eliminar a <strong>{nombreFila(modal.fila)}</strong> y su usuario? No se puede deshacer.
              Si tiene registros asociados (recorridos, credenciales, incidencias…), la base no lo permitirá.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="button" className={estiloBotonPeligro} onClick={eliminar}>Eliminar</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
