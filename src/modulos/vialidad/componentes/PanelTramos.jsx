'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283) — pestaña "Tramos" de la red vial (CRUD-02)
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, estiloInput, estiloBoton, estiloBotonPeligro, estiloBotonSecundario } from '@/components/ui/Formulario';
import TramoCampos, { tramoVacio, tramoAApi, tramoAFormulario } from './TramoCampos';
import { llamar } from '@/lib/cliente';

const COLUMNAS = [
  { clave: 'cod_via', titulo: 'Vía', render: (f) => `${f.cod_via}${f.via_nombre ? ` · ${f.via_nombre}` : ''}` },
  { clave: 'num_tramo', titulo: 'Tramo' },
  { clave: 'estructura', titulo: 'Estructura' },
  { clave: 'condicion_terreno', titulo: 'Terreno' },
  { clave: 'longitud', titulo: 'Longitud (m)', render: (f) => Number(f.longitud) },
  { clave: 'desnivel', titulo: 'Desnivel (m)', render: (f) => (Number(f.desnivel) > 0 ? '+' : '') + Number(f.desnivel) },
  { clave: 'modos', titulo: 'Modos permitidos', ordenable: false },
  { clave: 'estado', titulo: 'Estado', render: (f) => (f.estado === 'habilitado' ? 'habilitado' : <span className="font-medium text-red-700">cierre total</span>) },
];

function FormTramo({ inicial, onGuardado, onCancelar }) {
  const editando = Boolean(inicial);
  const nodos = useOpciones('nodos');
  const vias = useOpciones('vias');
  const [codVia, setCodVia] = useState(inicial?.cod_via ?? '');
  const [tramo, setTramo] = useState(inicial?.datos ?? tramoVacio());
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    const r = editando
      ? await llamar(`/api/tramos/${inicial.cod_via}/${inicial.num_tramo}`, 'PUT', tramoAApi(tramo))
      : await llamar('/api/tramos', 'POST', { cod_via: codVia, ...tramoAApi(tramo) });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Tramo actualizado' : 'Tramo creado');
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <Campo etiqueta="Vía" ayuda={editando ? 'El tramo no se puede cambiar de vía' : 'El número de tramo se asigna solo (siguiente de la vía)'}>
        <select className={estiloInput} value={codVia} onChange={(e) => setCodVia(e.target.value)} disabled={editando} required>
          <option value="">— Seleccione —</option>
          {vias.map((v) => <option key={v.cod_via} value={v.cod_via}>{v.cod_via} · {v.nombre ?? 'sin nombre'} ({v.tipo_via})</option>)}
        </select>
      </Campo>
      <TramoCampos valor={tramo} onChange={setTramo} nodos={nodos} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>
        <button type="submit" disabled={enviando} className={estiloBoton}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}

export default function PanelTramos() {
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [codVia, setCodVia] = useState('');
  const vias = useOpciones('vias');
  const guardado = (t) => { setModal(null); setMensaje(t); setVersion((v) => v + 1); };

  async function abrirEdicion(fila) {
    setError(null);
    const r = await llamar(`/api/tramos/${fila.cod_via}/${fila.num_tramo}`);
    if (!r.ok) return setError(r.error);
    setModal({ tipo: 'editar', inicial: { cod_via: fila.cod_via, num_tramo: fila.num_tramo, datos: tramoAFormulario(r.datos) } });
  }
  async function eliminar() {
    const r = await llamar(`/api/tramos/${modal.fila.cod_via}/${modal.fila.num_tramo}`, 'DELETE');
    if (!r.ok) return setModal({ ...modal, error: r.error });
    guardado('Tramo eliminado');
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select aria-label="Filtrar por vía" className={`${estiloInput} w-64`} value={codVia} onChange={(e) => setCodVia(e.target.value)}>
          <option value="">Todas las vías</option>
          {vias.map((v) => <option key={v.cod_via} value={v.cod_via}>{v.cod_via} · {v.nombre ?? 'sin nombre'}</option>)}
        </select>
        <button type="button" className={estiloBoton} onClick={() => { setMensaje(null); setModal({ tipo: 'nuevo' }); }}>Nuevo tramo</button>
      </div>
      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>
      <TablaDatos url="/api/tramos" columnas={COLUMNAS} version={version} filtros={{ cod_via: codVia }}
        claveFila={(f) => `${f.cod_via}-${f.num_tramo}`} placeholder="Buscar tramo…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button type="button" className={estiloBotonSecundario} onClick={() => abrirEdicion(fila)}>Editar</button>
            <button type="button" className={estiloBotonPeligro} onClick={() => setModal({ tipo: 'eliminar', fila })}>Eliminar</button>
          </div>
        )} />
      {modal?.tipo === 'nuevo' && (
        <Modal titulo="Nuevo tramo" onCerrar={() => setModal(null)} ancho="max-w-3xl"><FormTramo onGuardado={guardado} onCancelar={() => setModal(null)} /></Modal>
      )}
      {modal?.tipo === 'editar' && (
        <Modal titulo={`Editar tramo ${modal.inicial.num_tramo} de la vía ${modal.inicial.cod_via}`} onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <FormTramo inicial={modal.inicial} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar tramo" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm">¿Eliminar el tramo <strong>{modal.fila.num_tramo}</strong> de la vía <strong>{modal.fila.cod_via}</strong>? Sus nodos que queden sin uso también se eliminan. No se puede si hay paradas, accesos de hitos o comercios en él, ni si es el único tramo de la vía.</p>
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
