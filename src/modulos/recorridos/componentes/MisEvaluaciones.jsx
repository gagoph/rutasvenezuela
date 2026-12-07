'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-13 Mis evaluaciones (CRUD-14). Tabla con paginado, búsqueda y orden (TablaDatos de Andrés) y
// pestañas Todas / Recorridos / Visitas con su conteo.
//   Editar: calificación, seguridad percibida y opinión. Lo evaluado y la fecha de emisión no cambian.
//   Eliminar: con confirmación; el recorrido o la visita quedan sin evaluar y se pueden evaluar otra vez.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { Pestanas } from '@/components/ui/Pestanas';
import { CalificacionEstrellas } from '@/components/ui/dominio/CalificacionEstrellas';
import { IndiceSeguridad } from '@/components/ui/dominio/IndiceSeguridad';
import { CampoSoloLectura } from '@/components/ui/formulario/CampoSoloLectura';
import { estiloBoton, estiloBotonPeligro, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import CamposEvaluacion, { faltaEnEvaluacion } from './CamposEvaluacion';
import { fechaCorta } from './formato';

const TIPO = { recorrido: { icono: '🛣️', texto: 'Recorrido' }, visita: { icono: '🏛️', texto: 'Visita' } };

const evaluadoTexto = (f) => (f.tipo === 'recorrido'
  ? `Recorrido de ${f.evaluado} (${f.lugar}), completado el ${fechaCorta(f.fecha_experiencia)}`
  : `Visita a ${f.evaluado} (${f.lugar}) del ${fechaCorta(f.fecha_experiencia)}`);

const COLUMNAS = [
  { clave: 'cod_resena', titulo: 'Reseña', render: (f) => <span className="font-medium tabular-nums">N.º {f.cod_resena}</span> },
  {
    clave: 'evaluado', titulo: 'Evaluado',
    render: (f) => (
      <span className="flex items-start gap-1.5">
        <span aria-hidden="true">{TIPO[f.tipo].icono}</span>
        <span>
          <span className="font-medium">{f.evaluado}</span>
          <span className="block text-xs text-gray-500">
            {TIPO[f.tipo].texto} · {f.lugar} · {fechaCorta(f.fecha_experiencia)}
          </span>
        </span>
      </span>
    ),
  },
  { clave: 'emision', titulo: 'Emisión', render: (f) => fechaCorta(f.emision) },
  { clave: 'calificacion', titulo: 'Calificación', render: (f) => <CalificacionEstrellas valor={f.calificacion} tamano={14} /> },
  { clave: 'indice_seguridad', titulo: 'Seguridad percibida', render: (f) => <IndiceSeguridad valor={f.indice_seguridad} tamano={14} /> },
  {
    clave: 'opinion', titulo: 'Opinión', ordenable: false,
    render: (f) => <span className="line-clamp-2 max-w-xs text-gray-700" title={f.opinion}>{f.opinion}</span>,
  },
];

const PESTANAS = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'recorrido', etiqueta: 'De recorridos' },
  { id: 'visita', etiqueta: 'De visitas' },
];

export default function MisEvaluaciones() {
  const [version, setVersion] = useState(0);
  const [conteo, setConteo] = useState(null);
  const [modal, setModal] = useState(null); // { tipo: 'editar' | 'eliminar', fila }
  const [datos, setDatos] = useState(null);
  const [errorModal, setErrorModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    let activo = true;
    fetch('/api/evaluaciones?tamano=1')
      .then((r) => r.json())
      .then((d) => activo && d.conteo && setConteo(d.conteo))
      .catch(() => {});
    return () => { activo = false; };
  }, [version]);

  const pestanas = PESTANAS.map((p) => ({
    ...p,
    conteo: !conteo ? undefined
      : p.id === 'todas' ? conteo.evaluaciones_recorridos + conteo.evaluaciones_visitas
        : p.id === 'recorrido' ? conteo.evaluaciones_recorridos : conteo.evaluaciones_visitas,
  }));

  function abrir(tipo, fila) {
    setMensaje(null);
    setErrorModal(null);
    setDatos({ calificacion: fila.calificacion, indice_seguridad: fila.indice_seguridad, opinion: fila.opinion });
    setModal({ tipo, fila });
  }
  function terminar(texto) {
    setModal(null);
    setMensaje(texto);
    setVersion((v) => v + 1);
  }

  async function guardar(e) {
    e.preventDefault();
    const falta = faltaEnEvaluacion(datos);
    if (falta) return setErrorModal(falta);
    const r = await llamar(`/api/evaluaciones/${modal.fila.cod_resena}`, 'PUT', datos);
    if (!r.ok) return setErrorModal(r.error);
    terminar(`Reseña N.º ${r.datos.cod_resena} actualizada.`);
  }

  async function eliminar() {
    const { fila } = modal;
    const r = await llamar(`/api/evaluaciones/${fila.cod_resena}`, 'DELETE');
    if (!r.ok) return setErrorModal(r.error);
    terminar(`Reseña N.º ${fila.cod_resena} eliminada. ${fila.tipo === 'recorrido' ? 'El recorrido' : 'La visita'} se puede evaluar otra vez desde Mis recorridos y visitas.`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Cada evaluación nace de un recorrido completado o de una visita registrada (Restricciones 26, 27 y 32).
        </p>
        <Link href="/recorridos" className={estiloBoton}>Evaluar un recorrido o una visita</Link>
      </div>
      {mensaje && <Aviso tipo="ok">{mensaje}</Aviso>}

      <Pestanas pestanas={pestanas} porDefecto="todas">
        {(activa) => (
          <TablaDatos
            url="/api/evaluaciones" columnas={COLUMNAS} version={version}
            filtros={{ tipo: activa === 'todas' ? '' : activa }}
            claveFila={(f) => f.cod_resena} ordenInicial="emision" dirInicial="desc"
            placeholder="Buscar por código, ruta, hito, lugar u opinión…"
            acciones={(f) => (
              <span className="flex gap-2">
                <button type="button" className={estiloBotonSecundario} onClick={() => abrir('editar', f)}>Editar</button>
                <button type="button" className={estiloBotonSecundario} onClick={() => abrir('eliminar', f)}>Eliminar</button>
              </span>
            )}
          />
        )}
      </Pestanas>

      {modal?.tipo === 'editar' && (
        <Modal titulo={`Editar reseña N.º ${modal.fila.cod_resena}`} onCerrar={() => setModal(null)}>
          <form onSubmit={guardar} className="space-y-4">
            <div className="rounded border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800">
              <span className="block font-medium text-gray-700">Evaluado (no se puede cambiar)</span>
              {evaluadoTexto(modal.fila)}
            </div>
            <CamposEvaluacion datos={datos} onChange={setDatos} />
            <CampoSoloLectura etiqueta="Fecha de emisión" valor={fechaCorta(modal.fila.emision)}
              ayuda="Se conserva la fecha en que se emitió la reseña." />
            <Aviso>{errorModal}</Aviso>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className={estiloBoton}>Guardar cambios</button>
            </div>
          </form>
        </Modal>
      )}

      {modal?.tipo === 'eliminar' && (
        <Modal titulo="Eliminar evaluación" onCerrar={() => setModal(null)} ancho="max-w-lg">
          <div className="space-y-4">
            <p className="text-sm text-gray-800">
              ¿Eliminar la reseña N.º {modal.fila.cod_resena} ({evaluadoTexto(modal.fila)})? Esta acción no se puede deshacer.
            </p>
            <p className="text-sm text-gray-600">
              {modal.fila.tipo === 'recorrido' ? 'El recorrido' : 'La visita'} no se borra: queda sin evaluar y la puedes evaluar otra vez.
            </p>
            <Aviso>{errorModal}</Aviso>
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
