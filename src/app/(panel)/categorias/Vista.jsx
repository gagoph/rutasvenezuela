'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — I-02 Categorías (REQ-CRUD-03)
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import {
  Campo,
  estiloBoton,
  estiloBotonPeligro,
  estiloBotonSecundario,
  estiloInput,
} from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';

const COLUMNAS = [
  { clave: 'nombre_categoria', titulo: 'Nombre' },
  { clave: 'descripcion', titulo: 'Descripción', render: (f) => f.descripcion || '—' },
];

export default function PaginaCategorias() {
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const recargar = (textoOk) => {
    setModal(null);
    setMensaje(textoOk);
    setVersion((v) => v + 1);
  };

  async function guardar(e) {
    e.preventDefault();
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const esEdicion = modal.tipo === 'editar';
    const url = esEdicion
      ? `/api/categorias/${encodeURIComponent(modal.nombreOriginal)}`
      : '/api/categorias';
    const r = await llamar(url, esEdicion ? 'PUT' : 'POST', {
      nombre_categoria: modal.nombre_categoria,
      descripcion: modal.descripcion,
    });
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    recargar(esEdicion ? 'Categoría actualizada' : 'Categoría creada');
  }

  async function eliminar() {
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const r = await llamar(`/api/categorias/${encodeURIComponent(modal.fila.nombre_categoria)}`, 'DELETE');
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    recargar('Categoría eliminada');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Catálogo de temáticas que clasifican tanto hitos como rutas turísticas (REQ-CRUD-03).
        </p>
        <button
          type="button"
          className={estiloBoton}
          onClick={() => {
            setMensaje(null);
            setModal({ tipo: 'nueva', nombre_categoria: '', descripcion: '', enviando: false, error: null });
          }}
        >
          + Nueva categoría
        </button>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>

      <TablaDatos
        url="/api/categorias"
        columnas={COLUMNAS}
        version={version}
        claveFila={(f) => f.nombre_categoria}
        ordenInicial="nombre_categoria"
        placeholder="Buscar por nombre o descripción…"
        acciones={(fila) => (
          <div className="flex gap-2">
            <button
              type="button"
              className={estiloBotonSecundario}
              onClick={() => {
                setMensaje(null);
                setModal({
                  tipo: 'editar',
                  nombreOriginal: fila.nombre_categoria,
                  nombre_categoria: fila.nombre_categoria,
                  descripcion: fila.descripcion ?? '',
                  enviando: false,
                  error: null,
                });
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

      {(modal?.tipo === 'nueva' || modal?.tipo === 'editar') && (
        <Modal
          titulo={modal.tipo === 'nueva' ? 'Nueva categoría' : `Editar categoría: ${modal.nombreOriginal}`}
          onCerrar={() => setModal(null)}
          ancho="max-w-lg"
        >
          <form onSubmit={guardar} className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <Campo etiqueta="Nombre *" ayuda="Único entre categorías.">
              <input
                required
                className={estiloInput}
                value={modal.nombre_categoria}
                onChange={(e) => setModal({ ...modal, nombre_categoria: e.target.value })}
                placeholder="Ej.: gastronómica"
              />
            </Campo>
            <Campo etiqueta="Descripción" ayuda="Opcional; orienta al clasificar hitos y rutas.">
              <textarea
                rows={3}
                className={estiloInput}
                value={modal.descripcion}
                onChange={(e) => setModal({ ...modal, descripcion: e.target.value })}
              />
            </Campo>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="submit" disabled={modal.enviando} className={estiloBoton}>
                {modal.enviando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar categoría" onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm text-gray-700">
              ¿Eliminar la categoría <strong>{modal.fila.nombre_categoria}</strong>? No se podrá eliminar si está
              asignada a hitos o rutas.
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