'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — I-03 Catálogo de hitos (REQ-CRUD-03)
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { clasesChip } from '@/lib/estados';
import { codificarClave } from '@/modulos/territorio/clave';
import { llamar } from '@/lib/cliente';

const ESTADOS_OPERATIVOS = [
  'disponible',
  'en restauración',
  'clausurado temporalmente',
  'cerrado permanentemente',
];

const COLUMNAS = [
  { clave: 'nombre_hito', titulo: 'Hito' },
  {
    clave: 'nombre_estado',
    titulo: 'Ubicación',
    render: (f) => `${f.nombre_parroquia}, ${f.nombre_municipio} (${f.nombre_estado})`,
  },
  {
    clave: 'categorias',
    titulo: 'Categorías',
    ordenable: false,
    render: (f) => (
      <div className="flex flex-wrap gap-1">
        {(f.categorias ?? []).map((c) => (
          <span key={c} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">
            {c}
          </span>
        ))}
      </div>
    ),
  },
  {
    clave: 'estado_operativo',
    titulo: 'Estado operativo',
    render: (f) => (
      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${clasesChip(f.estado_operativo)}`}>
        {f.estado_operativo}
      </span>
    ),
  },
  {
    clave: 'libre_acceso',
    titulo: 'Acceso',
    render: (f) => (f.libre_acceso ? 'Libre (24/7)' : 'Con horario'),
  },
];

export default function PaginaHitos() {
  const [version, setVersion] = useState(0);
  const [opciones, setOpciones] = useState({ estados: [], categorias: [] });
  const [estado, setEstado] = useState('');
  const [categoria, setCategoria] = useState('');
  const [estadoOperativo, setEstadoOperativo] = useState('');
  const [modalEliminar, setModalEliminar] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    llamar('/api/hitos/opciones').then((r) => {
      if (r.ok) setOpciones({ estados: r.datos.estados, categorias: r.datos.categorias });
    });
  }, []);

  async function eliminar() {
    setModalEliminar((m) => ({ ...m, enviando: true, error: null }));
    const f = modalEliminar.fila;
    const id = codificarClave([f.nombre_estado, f.nombre_municipio, f.nombre_parroquia, f.nombre_hito]);
    const r = await llamar(`/api/hitos/${id}`, 'DELETE');
    if (!r.ok) return setModalEliminar((m) => ({ ...m, enviando: false, error: r.error }));
    setModalEliminar(null);
    setMensaje(`Hito "${f.nombre_hito}" eliminado`);
    setVersion((v) => v + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Puntos de interés patrimoniales, culturales y naturales, con sus horarios, eventos y anclajes RA (REQ-CRUD-03).
        </p>
        <Link href="/hitos/nuevo" className={estiloBoton}>
          + Nuevo hito
        </Link>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filtrar por estado"
          className={`${estiloInput} w-48`}
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {opciones.estados.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        <select
          aria-label="Filtrar por categoría"
          className={`${estiloInput} w-48`}
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {opciones.categorias.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filtrar por estado operativo"
          className={`${estiloInput} w-56`}
          value={estadoOperativo}
          onChange={(e) => setEstadoOperativo(e.target.value)}
        >
          <option value="">Todos los estados operativos</option>
          {ESTADOS_OPERATIVOS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <TablaDatos
        url="/api/hitos"
        columnas={COLUMNAS}
        version={version}
        filtros={{ estado, categoria, estado_operativo: estadoOperativo }}
        claveFila={(f) => `${f.nombre_estado}|${f.nombre_municipio}|${f.nombre_parroquia}|${f.nombre_hito}`}
        ordenInicial="nombre_hito"
        placeholder="Buscar hito o parroquia…"
        acciones={(fila) => {
          const id = codificarClave([
            fila.nombre_estado,
            fila.nombre_municipio,
            fila.nombre_parroquia,
            fila.nombre_hito,
          ]);
          return (
            <div className="flex gap-2">
              <Link href={`/hitos/${id}`} className={estiloBotonSecundario}>
                Editar / Detalle
              </Link>
              <button
                type="button"
                className={estiloBotonPeligro}
                onClick={() => {
                  setMensaje(null);
                  setModalEliminar({ fila, enviando: false, error: null });
                }}
              >
                Eliminar
              </button>
            </div>
          );
        }}
      />

      {modalEliminar && (
        <Modal titulo="Eliminar hito" onCerrar={() => setModalEliminar(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modalEliminar.error}</Aviso>
            <p className="text-sm text-gray-700">
              ¿Eliminar el hito <strong>{modalEliminar.fila.nombre_hito}</strong>? Si forma parte de alguna ruta,
              experiencia, visita o incidencia, primero deberá desasociarlo.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModalEliminar(null)}>
                Cancelar
              </button>
              <button
                type="button"
                disabled={modalEliminar.enviando}
                className={estiloBotonPeligro}
                onClick={eliminar}
              >
                {modalEliminar.enviando ? 'Eliminando…' : 'Eliminar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}