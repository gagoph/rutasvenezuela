'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283) — pestaña "Nodos" de la red vial (CRUD-02)
// Los nodos se crean desde el formulario de tramo: un nodo no puede existir sin un tramo que lo use.
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput, estiloBoton, estiloBotonPeligro, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';

const COLUMNAS = [
  { clave: 'cod_nodo', titulo: 'Código' },
  { clave: 'latitud', titulo: 'Latitud', render: (f) => Number(f.latitud).toFixed(6) },
  { clave: 'longitud', titulo: 'Longitud', render: (f) => Number(f.longitud).toFixed(6) },
  { clave: 'elevacion', titulo: 'Elevación (m)', render: (f) => Number(f.elevacion) },
  { clave: 'tramos', titulo: 'Tramos que lo usan' },
];

function FormNodo({ nodo, onGuardado, onCancelar }) {
  const [f, setF] = useState({ latitud: String(Number(nodo.latitud)), longitud: String(Number(nodo.longitud)), elevacion: String(Number(nodo.elevacion)) });
  const [error, setError] = useState(null);
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    const r = await llamar(`/api/nodos/${nodo.cod_nodo}`, 'PUT', f);
    if (!r.ok) return setError(r.error);
    onGuardado('Nodo actualizado');
  }
  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid grid-cols-3 gap-3">
        <Campo etiqueta="Latitud"><input type="number" step="any" className={estiloInput} value={f.latitud} onChange={cambiar('latitud')} required /></Campo>
        <Campo etiqueta="Longitud"><input type="number" step="any" className={estiloInput} value={f.longitud} onChange={cambiar('longitud')} required /></Campo>
        <Campo etiqueta="Elevación (m)"><input type="number" step="any" className={estiloInput} value={f.elevacion} onChange={cambiar('elevacion')} required /></Campo>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>
        <button type="submit" className={estiloBoton}>Guardar</button>
      </div>
    </form>
  );
}

export default function PanelNodos() {
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const guardado = (t) => { setModal(null); setMensaje(t); setVersion((v) => v + 1); };

  async function eliminar() {
    const r = await llamar(`/api/nodos/${modal.fila.cod_nodo}`, 'DELETE');
    if (!r.ok) return setModal({ ...modal, error: r.error });
    guardado('Nodo eliminado');
  }

  return (
    <div className="space-y-3">
      <Aviso tipo="info">Los nodos nuevos se crean desde el formulario de un tramo (todo nodo debe ser inicio o fin de algún tramo).</Aviso>
      <Aviso tipo="ok">{mensaje}</Aviso>
      <TablaDatos url="/api/nodos" columnas={COLUMNAS} version={version} claveFila={(f) => f.cod_nodo} ordenInicial="cod_nodo" placeholder="Buscar nodo…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button type="button" className={estiloBotonSecundario} onClick={() => setModal({ tipo: 'editar', fila })}>Editar</button>
            <button type="button" className={estiloBotonPeligro} onClick={() => setModal({ tipo: 'eliminar', fila })}>Eliminar</button>
          </div>
        )} />
      {modal?.tipo === 'editar' && (
        <Modal titulo={`Editar nodo ${modal.fila.cod_nodo}`} onCerrar={() => setModal(null)} ancho="max-w-lg">
          <FormNodo nodo={modal.fila} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar nodo" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm">¿Eliminar el nodo <strong>{modal.fila.cod_nodo}</strong>? Solo se puede si ningún tramo lo usa.</p>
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
