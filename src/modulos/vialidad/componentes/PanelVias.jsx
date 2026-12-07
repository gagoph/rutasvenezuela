'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283) — pestaña "Vías" de la red vial (CRUD-02)
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, estiloInput, estiloBoton, estiloBotonPeligro, estiloBotonSecundario } from '@/components/ui/Formulario';
import TramoCampos, { tramoVacio, tramoAApi } from './TramoCampos';
import { llamar } from '@/lib/cliente';

const TIPOS = ['calle', 'avenida', 'bulevar', 'caminería', 'sendero', 'puente'];
const COLUMNAS = [
  { clave: 'cod_via', titulo: 'Código' },
  { clave: 'nombre', titulo: 'Nombre', render: (f) => f.nombre ?? <em className="text-gray-500">sin nombre</em> },
  { clave: 'tipo_via', titulo: 'Tipo' },
  { clave: 'tramos', titulo: 'Tramos' },
];

function FormVia({ via, onGuardado, onCancelar }) {
  const editando = Boolean(via);
  const nodos = useOpciones('nodos');
  const [f, setF] = useState({ nombre: via?.nombre ?? '', tipo_via: via?.tipo_via ?? 'calle' });
  const [tramo, setTramo] = useState(tramoVacio());
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    const r = editando
      ? await llamar(`/api/vias/${via.cod_via}`, 'PUT', f)
      : await llamar('/api/vias', 'POST', { ...f, tramo: tramoAApi(tramo) });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Vía actualizada' : 'Vía creada con su primer tramo');
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre" ayuda="Opcional: muchos senderos no tienen nombre">
          <input className={estiloInput} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} maxLength={120} />
        </Campo>
        <Campo etiqueta="Tipo de vía">
          <select className={estiloInput} value={f.tipo_via} onChange={(e) => setF({ ...f, tipo_via: e.target.value })}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select>
        </Campo>
      </div>
      {!editando && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-800">Primer tramo (toda vía debe tener al menos uno)</h3>
          <TramoCampos valor={tramo} onChange={setTramo} nodos={nodos} />
        </div>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>
        <button type="submit" disabled={enviando} className={estiloBoton}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}

export default function PanelVias() {
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const guardado = (t) => { setModal(null); setMensaje(t); setVersion((v) => v + 1); };

  async function eliminar() {
    const r = await llamar(`/api/vias/${modal.fila.cod_via}`, 'DELETE');
    if (!r.ok) return setModal({ ...modal, error: r.error });
    guardado('Vía eliminada junto con sus tramos');
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button type="button" className={estiloBoton} onClick={() => { setMensaje(null); setModal({ tipo: 'nueva' }); }}>Nueva vía</button>
      </div>
      <Aviso tipo="ok">{mensaje}</Aviso>
      <TablaDatos url="/api/vias" columnas={COLUMNAS} version={version} claveFila={(f) => f.cod_via} ordenInicial="cod_via"
        placeholder="Buscar vía…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button type="button" className={estiloBotonSecundario} onClick={() => setModal({ tipo: 'editar', fila })}>Editar</button>
            <button type="button" className={estiloBotonPeligro} onClick={() => setModal({ tipo: 'eliminar', fila })}>Eliminar</button>
          </div>
        )} />
      {modal?.tipo === 'nueva' && (
        <Modal titulo="Nueva vía" onCerrar={() => setModal(null)} ancho="max-w-3xl"><FormVia onGuardado={guardado} onCancelar={() => setModal(null)} /></Modal>
      )}
      {modal?.tipo === 'editar' && (
        <Modal titulo={`Editar vía ${modal.fila.cod_via}`} onCerrar={() => setModal(null)} ancho="max-w-lg">
          <FormVia via={modal.fila} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar vía" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm">¿Eliminar la vía <strong>{modal.fila.nombre ?? `código ${modal.fila.cod_via}`}</strong> con sus {modal.fila.tramos} tramo(s)? No se puede si hay paradas, accesos de hitos o comercios en alguno de sus tramos.</p>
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
