'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — Catálogo general de puntos de anclaje RA (REQ-CRUD-05)
import { useEffect, useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import FormAnclaje from '@/modulos/realidad-aumentada/componentes/FormAnclaje';
import { codificarClave } from '@/modulos/territorio/clave';
import { llamar } from '@/lib/cliente';

const COLUMNAS = [
  { clave: 'nombre_hito', titulo: 'Hito' },
  { clave: 'num_anclaje', titulo: '#' },
  {
    clave: 'id_recurso_3d',
    titulo: 'Recurso 3D',
    render: (f) => <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">{f.id_recurso_3d}</code>,
  },
  {
    clave: 'latitud',
    titulo: 'Coordenadas',
    ordenable: false,
    render: (f) => `${f.latitud}, ${f.longitud} (+${f.altitud_suelo} m)`,
  },
  { clave: 'radio_activacion', titulo: 'Radio (m)' },
  { clave: 'escala', titulo: 'Escala' },
  {
    clave: 'hipervinculos',
    titulo: 'Enlaces',
    ordenable: false,
    render: (f) => `${f.hipervinculos?.length ?? 0} enlace(s)`,
  },
];

export default function PaginaAnclajesRA() {
  const [version, setVersion] = useState(0);
  const [opciones, setOpciones] = useState({ estados: [], hitos: [] });
  const [estado, setEstado] = useState('');
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    llamar('/api/hitos/opciones').then((r) => {
      if (r.ok) setOpciones({ estados: r.datos.estados, hitos: r.datos.hitos });
    });
  }, []);

  const guardado = (msg) => {
    setModal(null);
    setMensaje(msg);
    setVersion((v) => v + 1);
  };

  async function eliminar() {
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const f = modal.fila;
    const id = codificarClave([f.nombre_estado, f.nombre_municipio, f.nombre_parroquia, f.nombre_hito, f.num_anclaje]);
    const r = await llamar(`/api/anclajes/${id}`, 'DELETE');
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    guardado('Punto de anclaje eliminado');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Gestión centralizada de puntos de anclaje geoespaciales de Realidad Aumentada (REQ-CRUD-05).
        </p>
        <button
          type="button"
          className={estiloBoton}
          onClick={() => {
            setMensaje(null);
            setModal({ tipo: 'nuevo' });
          }}
        >
          + Nuevo punto de anclaje
        </button>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filtrar por estado"
          className={`${estiloInput} w-52`}
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {opciones.estados.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <TablaDatos
        url="/api/anclajes"
        columnas={COLUMNAS}
        version={version}
        filtros={{ estado }}
        claveFila={(f) => `${f.nombre_estado}|${f.nombre_municipio}|${f.nombre_parroquia}|${f.nombre_hito}|${f.num_anclaje}`}
        ordenInicial="nombre_hito"
        placeholder="Buscar por hito o recurso 3D…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button
              type="button"
              className={estiloBotonSecundario}
              onClick={() => {
                setMensaje(null);
                setModal({ tipo: 'editar', anclaje: fila });
              }}
            >
              Editar
            </button>
            <button
              type="button"
              className={estiloBotonPeligro}
              onClick={() => {
                setMensaje(null);
                setModal({ tipo: 'eliminar', fila, enviando: false, error: null });
              }}
            >
              Eliminar
            </button>
          </div>
        )}
      />

      {modal?.tipo === 'nuevo' && (
        <Modal titulo="Nuevo punto de anclaje RA" onCerrar={() => setModal(null)} ancho="max-w-2xl">
          <FormAnclaje hitosDisponibles={opciones.hitos} onGuardado={guardado} onCancelar={() => setModal(null)} />
        </Modal>
      )}

      {modal?.tipo === 'editar' && (
        <Modal
          titulo={`Editar anclaje #${modal.anclaje.num_anclaje} — ${modal.anclaje.nombre_hito}`}
          onCerrar={() => setModal(null)}
          ancho="max-w-2xl"
        >
          <FormAnclaje
            hitosDisponibles={opciones.hitos}
            inicial={modal.anclaje}
            onGuardado={guardado}
            onCancelar={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar punto de anclaje" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm text-gray-700">
              ¿Eliminar el anclaje <strong>#{modal.fila.num_anclaje}</strong> ({modal.fila.id_recurso_3d}) de{' '}
              <strong>{modal.fila.nombre_hito}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="button" disabled={modal.enviando} className={estiloBotonPeligro} onClick={eliminar}>
                {modal.enviando ? 'Eliminando…' : 'Eliminar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}