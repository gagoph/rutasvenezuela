'use client';
// Responsable: Andrés Castellanos — CRUD-07: paradas de transporte y puntos de transbordo
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import FormParada, { paradaAFormulario } from '@/modulos/vialidad/componentes/FormParada';
import { llamar } from '@/lib/cliente';

const COLUMNAS = [
  { clave: 'cod_terminal', titulo: 'Código' },
  { clave: 'nombre', titulo: 'Nombre' },
  { clave: 'modalidad', titulo: 'Modalidad' },
  { clave: 'tarifa_basica', titulo: 'Tarifa (Bs.)', render: (f) => Number(f.tarifa_basica).toFixed(2) },
  { clave: 'nivel_accesibilidad', titulo: 'Accesibilidad' },
  { clave: 'estado_disponibilidad', titulo: 'Estado' },
  { clave: 'hora_apertura', titulo: 'Horario', ordenable: false, render: (f) => `${f.hora_apertura} – ${f.hora_cierre}` },
  { clave: 'frecuencia_promedio', titulo: 'Frec. (min)' },
  { clave: 'aforo_maximo', titulo: 'Aforo' },
];

export default function ParadasCliente() {
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null); // { tipo: 'nueva' | 'editar' | 'eliminar', ... }
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [modalidad, setModalidad] = useState('');
  const [estado, setEstado] = useState('');

  const guardado = (texto) => { setModal(null); setMensaje(texto); setVersion((v) => v + 1); };

  async function abrirEdicion(fila) {
    setError(null);
    const r = await llamar(`/api/paradas/${encodeURIComponent(fila.cod_terminal)}`);
    if (!r.ok) return setError(r.error);
    setModal({ tipo: 'editar', parada: paradaAFormulario(r.datos) });
  }

  async function eliminar() {
    const r = await llamar(`/api/paradas/${encodeURIComponent(modal.fila.cod_terminal)}`, 'DELETE');
    if (!r.ok) { setModal({ ...modal, error: r.error }); return; }
    guardado('Parada eliminada');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-600">Estaciones de metro, paradas de autobús, embarcaderos y teleféricos (CRUD-07).</p>
        </div>
        <button type="button" className={estiloBoton} onClick={() => { setMensaje(null); setModal({ tipo: 'nueva' }); }}>Nueva parada</button>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>

      <div className="flex flex-wrap gap-3">
        <select aria-label="Filtrar por modalidad" className={`${estiloInput} w-52`} value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
          <option value="">Todas las modalidades</option>
          {['metro', 'autobús urbano', 'embarcadero', 'transporte por cable'].map((m) => <option key={m}>{m}</option>)}
        </select>
        <select aria-label="Filtrar por estado" className={`${estiloInput} w-52`} value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {['activa', 'en mantenimiento', 'fuera de servicio'].map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>

      <TablaDatos
        url="/api/paradas" columnas={COLUMNAS} version={version} filtros={{ modalidad, estado }}
        claveFila={(f) => f.cod_terminal} ordenInicial="nombre" placeholder="Buscar por código, nombre o modalidad…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button type="button" className={estiloBotonSecundario} onClick={() => abrirEdicion(fila)}>Editar</button>
            <button type="button" className={estiloBotonPeligro} onClick={() => setModal({ tipo: 'eliminar', fila })}>Eliminar</button>
          </div>
        )}
      />

      {modal?.tipo === 'nueva' && (
        <Modal titulo="Nueva parada" onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <FormParada onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'editar' && (
        <Modal titulo={`Editar parada ${modal.parada.cod_terminal}`} onCerrar={() => setModal(null)} ancho="max-w-3xl">
          <FormParada inicial={modal.parada} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar parada" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm">¿Eliminar la parada <strong>{modal.fila.nombre}</strong> ({modal.fila.cod_terminal})? Si forma parte de alguna ruta, primero debe quitarla del itinerario.</p>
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
