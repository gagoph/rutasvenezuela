'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// I-09 Detalle de incidencia (CRUD-13 y FVA-02). Datos del reporte, línea de tiempo
// (detección → confirmación → prórrogas → cierre) y las acciones que permite su estado:
//   preliminar: Confirmar (sp_confirmar_incidencia) o Descartar por no verídica (sp_descartar_incidencia)
//   activa:     Registrar prórroga (sp_registrar_prorroga) o Cerrar incidencia (sp_cerrar_incidencia)
//   resuelta:   solo lectura
// En una incidencia crítica activa se muestra el aviso por correo a los visitantes (PanelAviso).
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import Modal from '@/components/ui/Modal';
import { ChipEstado } from '@/components/ui/ChipEstado';
import { LineaTiempo } from '@/components/ui/dominio/LineaTiempo';
import { Campo, estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import PanelAviso from './PanelAviso';
import { ESTADO, SEVERIDAD, SEVERIDAD_FEMENINO, TIPO_REPORTANTE, fechaCorta, numeroReporte } from './formato';

// "2027-02-10" → "2027-02-11" (la prórroga debe ser posterior a la fecha límite vigente)
function diaSiguiente(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function lineaDeTiempo(inc) {
  const items = [{
    id: 'deteccion', marcador: '1', titulo: `Detección · ${fechaCorta(inc.deteccion)}`,
    detalle: `Reportada por ${TIPO_REPORTANTE[inc.tipo_reportante].toLowerCase()}: ${inc.nombre_reportante} (${inc.reportante})`,
  }];
  if (inc.tipo_reportante === 'institución') {
    items.push({ id: 'confirmacion', marcador: '2', titulo: 'Nace activa', detalle: 'La registró una institución: no requiere confirmación.' });
  } else if (inc.fecha_conf) {
    items.push({ id: 'confirmacion', marcador: '2', titulo: `Confirmación · ${fechaCorta(inc.fecha_conf)}`, detalle: `${inc.institucion_conf} (${inc.rif_inst_conf})` });
  } else {
    items.push({ id: 'confirmacion', marcador: '2', titulo: 'Confirmación pendiente', detalle: 'Una institución debe confirmarla o descartarla.', atenuado: true });
  }
  inc.historial_prorrogas.forEach((p, i) => {
    items.push({ id: `prorroga-${p.nueva_fecha}`, marcador: 'P', titulo: `Prórroga ${i + 1} · hasta ${fechaCorta(p.nueva_fecha)}`, detalle: p.justificacion });
  });
  if (inc.fecha_cier) {
    items.push({ id: 'cierre', marcador: '✓', titulo: `Cierre · ${fechaCorta(inc.fecha_cier)}`, detalle: `${inc.institucion_cier} (${inc.rif_inst_cier})`, actual: true });
  } else {
    items.push({ id: 'cierre', marcador: '✓', titulo: 'Cierre pendiente', detalle: `Resolución estimada: ${fechaCorta(inc.fecha_limite)}`, atenuado: true });
  }
  return items;
}

export default function DetalleIncidencia({ id, esInstitucion, abrirAviso = false }) {
  const router = useRouter();
  const [inc, setInc] = useState(null);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [modal, setModal] = useState(null); // 'confirmar' | 'descartar' | 'prorroga' | 'cerrar'
  const [errorModal, setErrorModal] = useState(null);
  const [form, setForm] = useState({});
  const [recienConfirmada, setRecienConfirmada] = useState(abrirAviso);

  const cargar = useCallback(async () => {
    const r = await llamar(`/api/incidencias/${id}`);
    if (r.ok) setInc(r.datos); else setError(r.error);
  }, [id]);

  useEffect(() => { cargar(); }, [cargar]);

  function abrir(tipo) {
    setMensaje(null);
    setErrorModal(null);
    setForm(tipo === 'confirmar' ? { severidad: inc.severidad, fecha_estimada_resolucion: '' }
      : tipo === 'prorroga' ? { nueva_fecha: '', justificacion: '' } : {});
    setModal(tipo);
  }
  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  async function ejecutar(url, metodo, cuerpo, exito) {
    const r = await llamar(url, metodo, cuerpo);
    if (!r.ok) return setErrorModal(r.error);
    setModal(null);
    exito(r.datos);
  }

  const base = `/api/incidencias/${id}`;
  const confirmar = (e) => {
    e.preventDefault();
    ejecutar(`${base}/confirmar`, 'POST', form, (datos) => {
      setInc(datos);
      setRecienConfirmada(datos.severidad === 'crítico');
      setMensaje(`Incidencia confirmada: ahora está ACTIVA con severidad ${SEVERIDAD_FEMENINO[datos.severidad]}.`);
    });
  };
  const descartar = () => ejecutar(base, 'DELETE', undefined, () => router.push('/incidencias?tab=preliminar'));
  const prorrogar = (e) => {
    e.preventDefault();
    ejecutar(`${base}/prorroga`, 'POST', form, (datos) => {
      setInc(datos);
      setMensaje(`Prórroga registrada: la nueva fecha límite es ${fechaCorta(datos.fecha_limite)}.`);
    });
  };
  const cerrar = () => ejecutar(`${base}/cerrar`, 'POST', {}, (datos) => {
    setInc(datos);
    setMensaje('Incidencia cerrada: ahora está RESUELTA.');
  });

  if (error) {
    return (
      <div className="space-y-3">
        <Aviso>{error}</Aviso>
        <Link href="/incidencias" className={estiloBotonSecundario}>Volver a la bandeja</Link>
      </div>
    );
  }
  if (!inc) return <p className="text-sm text-gray-500">Cargando…</p>;

  const critica = inc.severidad === 'crítico';
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/incidencias" className="text-sm text-blue-700 hover:underline">← Bandeja de incidencias</Link>
        {esInstitucion && (
          <div className="flex flex-wrap gap-2">
            {inc.estado === 'preliminar' && (<>
              <button type="button" className={estiloBoton} onClick={() => abrir('confirmar')}>Confirmar</button>
              <button type="button" className={estiloBotonPeligro} onClick={() => abrir('descartar')}>Descartar por no verídica</button>
            </>)}
            {inc.estado === 'activo' && (<>
              <button type="button" className={estiloBotonSecundario} onClick={() => abrir('prorroga')}>Registrar prórroga</button>
              <button type="button" className={estiloBoton} onClick={() => abrir('cerrar')}>Cerrar incidencia</button>
            </>)}
          </div>
        )}
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>
      {inc.vencida && (
        <Aviso>Esta incidencia activa venció el {fechaCorta(inc.fecha_limite)}: requiere una prórroga o su cierre.</Aviso>
      )}

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900">Reporte N.º {numeroReporte(inc.num_reporte)}</h2>
            <ChipEstado estado={ESTADO[inc.estado].color}>{ESTADO[inc.estado].texto}</ChipEstado>
            <ChipEstado estado={inc.severidad}>{SEVERIDAD[inc.severidad]}</ChipEstado>
          </div>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-gray-500">Afecta a</dt>
            <dd>
              {inc.tipo_afecta === 'hito'
                ? <>🏛️ {inc.nombre_hito} <span className="text-gray-500">({inc.parroquia_hito}, {inc.municipio_hito}, {inc.estado_hito})</span></>
                : <>🛣️ {inc.afecta} <span className="text-gray-500">(vía {inc.cod_via}, tramo {inc.num_tramo})</span></>}
            </dd>
            <dt className="text-gray-500">Reportada por</dt>
            <dd>{TIPO_REPORTANTE[inc.tipo_reportante]}: {inc.nombre_reportante} <span className="text-gray-500">({inc.reportante})</span></dd>
            <dt className="text-gray-500">Detección</dt><dd>{fechaCorta(inc.deteccion)}</dd>
            <dt className="text-gray-500">Fecha estimada original</dt><dd>{fechaCorta(inc.fecha_estimada)}</dd>
            <dt className="text-gray-500">Fecha límite vigente</dt>
            <dd>{fechaCorta(inc.fecha_limite)}{inc.prorrogas > 0 && <span className="text-gray-500"> (con {inc.prorrogas} prórroga(s))</span>}</dd>
          </dl>
          <div>
            <h3 className="mb-1 text-sm font-medium text-gray-700">Narrativa del evento</h3>
            <p className="whitespace-pre-wrap text-sm text-gray-900">{inc.narrativa}</p>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-base font-semibold text-gray-900">Línea de tiempo</h2>
          <LineaTiempo items={lineaDeTiempo(inc)} />
        </section>
      </div>

      {esInstitucion && inc.estado === 'activo' && critica && (
        <PanelAviso key={inc.fecha_limite} numReporte={inc.num_reporte} recienConfirmada={recienConfirmada} />
      )}

      {modal === 'confirmar' && (
        <Modal titulo={`Confirmar incidencia ${numeroReporte(inc.num_reporte)}`} onCerrar={() => setModal(null)} ancho="max-w-lg">
          <form onSubmit={confirmar} className="space-y-4">
            <p className="text-sm text-gray-700">Al confirmarla pasa a ACTIVA con tu institución y la hora actual (R21, R31).</p>
            <Campo etiqueta="Severidad" ayuda="Ratifica la severidad propuesta o cámbiala.">
              <select className={estiloInput} value={form.severidad} onChange={cambiar('severidad')}>
                {Object.entries(SEVERIDAD).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Nueva fecha estimada de resolución (opcional)"
              ayuda={`Actual: ${fechaCorta(inc.fecha_estimada)}. Úsala si ya venció: una activa no puede estar vencida (R24).`}>
              <input type="date" className={estiloInput} value={form.fecha_estimada_resolucion}
                min={inc.deteccion.slice(0, 10)} onChange={cambiar('fecha_estimada_resolucion')} />
            </Campo>
            {form.severidad === 'crítico' && (
              <Aviso tipo="info">Al confirmarla como crítica se mostrará el aviso por correo a los visitantes afectados (FVA-02).</Aviso>
            )}
            <Aviso>{errorModal}</Aviso>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className={estiloBoton}>Confirmar</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'descartar' && (
        <Modal titulo={`Descartar incidencia ${numeroReporte(inc.num_reporte)}`} onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <p className="text-sm">
              ¿Descartar este reporte por no ser verídico? Se <strong>elimina</strong> de la plataforma y no se puede deshacer.
            </p>
            <Aviso>{errorModal}</Aviso>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="button" className={estiloBotonPeligro} onClick={descartar}>Descartar</button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'prorroga' && (
        <Modal titulo={`Registrar prórroga · incidencia ${numeroReporte(inc.num_reporte)}`} onCerrar={() => setModal(null)} ancho="max-w-lg">
          <form onSubmit={prorrogar} className="space-y-4">
            <Campo etiqueta="Nueva fecha" ayuda={`Posterior a la fecha límite vigente (${fechaCorta(inc.fecha_limite)}) (R18).`}>
              <input type="date" className={estiloInput} value={form.nueva_fecha} min={diaSiguiente(inc.fecha_limite)}
                onChange={cambiar('nueva_fecha')} required />
            </Campo>
            <Campo etiqueta="Justificación">
              <textarea className={estiloInput} rows={3} maxLength={2000} value={form.justificacion}
                onChange={cambiar('justificacion')} required />
            </Campo>
            <Aviso>{errorModal}</Aviso>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className={estiloBoton}>Registrar prórroga</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'cerrar' && (
        <Modal titulo={`Cerrar incidencia ${numeroReporte(inc.num_reporte)}`} onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <p className="text-sm">
              ¿Marcar la incidencia como <strong>RESUELTA</strong>? Queda registrado que tu institución la cerró ahora (R22, R31).
            </p>
            <Aviso>{errorModal}</Aviso>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="button" className={estiloBoton} onClick={cerrar}>Cerrar incidencia</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
