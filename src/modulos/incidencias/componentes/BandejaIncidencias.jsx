'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// I-08 Bandeja de incidencias (CRUD-13). Pestañas por estado con su conteo, tabla con paginado,
// búsqueda y orden (TablaDatos de Andrés), filtros por severidad y vencidas, y "Registrar incidencia"
// (solo una institución: las que registra nacen activas). Cada fila abre el detalle (I-09).
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { Pestanas } from '@/components/ui/Pestanas';
import { ChipEstado } from '@/components/ui/ChipEstado';
import { estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import FormIncidencia from './FormIncidencia';
import { ESTADO, SEVERIDAD, TIPO_REPORTANTE, fechaCorta, numeroReporte } from './formato';

const COLUMNAS = [
  {
    clave: 'num_reporte', titulo: 'N.º de reporte',
    render: (f) => <Link href={`/incidencias/${f.num_reporte}`} className="font-medium text-blue-700 hover:underline">{numeroReporte(f.num_reporte)}</Link>,
  },
  {
    clave: 'afecta', titulo: 'Afecta a',
    render: (f) => (
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true">{f.tipo_afecta === 'hito' ? '🏛️' : '🛣️'}</span>
        <span>{f.afecta}</span>
        <span className="text-xs text-gray-500">({f.tipo_afecta})</span>
      </span>
    ),
  },
  {
    clave: 'reportante', titulo: 'Reportada por',
    render: (f) => (
      <span>
        <span className="block text-xs text-gray-500">{TIPO_REPORTANTE[f.tipo_reportante]}</span>
        {f.reportante}
      </span>
    ),
  },
  { clave: 'deteccion', titulo: 'Detección', render: (f) => fechaCorta(f.deteccion) },
  {
    clave: 'fecha_limite', titulo: 'Resolución estimada',
    render: (f) => (
      <span>
        {fechaCorta(f.fecha_limite)}
        {f.prorrogas > 0 && <span className="block text-xs text-gray-500">{f.prorrogas} prórroga(s)</span>}
      </span>
    ),
  },
  { clave: 'severidad', titulo: 'Severidad', render: (f) => <ChipEstado estado={f.severidad}>{SEVERIDAD[f.severidad]}</ChipEstado> },
  {
    clave: 'estado', titulo: 'Estado',
    render: (f) => (
      <span className="flex flex-col items-start gap-1">
        <ChipEstado estado={ESTADO[f.estado].color}>{ESTADO[f.estado].texto}</ChipEstado>
        {f.vencida && <ChipEstado estado="requiere prórroga">Requiere prórroga o cierre</ChipEstado>}
      </span>
    ),
  },
];

const PESTANAS = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'preliminar', etiqueta: 'Preliminares' },
  { id: 'activo', etiqueta: 'Activas' },
  { id: 'resuelto', etiqueta: 'Resueltas' },
];

export default function BandejaIncidencias({ esInstitucion }) {
  const [version, setVersion] = useState(0);
  const [conteo, setConteo] = useState(null);
  const [severidad, setSeveridad] = useState('');
  const [soloVencidas, setSoloVencidas] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [registrada, setRegistrada] = useState(null);

  // Conteo de cada pestaña (lo devuelve la misma API de la tabla)
  useEffect(() => {
    let activo = true;
    fetch('/api/incidencias?tamano=1')
      .then((r) => r.json())
      .then((d) => activo && d.conteo && setConteo(d.conteo))
      .catch(() => {});
    return () => { activo = false; };
  }, [version]);

  const total = conteo ? conteo.preliminar + conteo.activo + conteo.resuelto : undefined;
  const pestanas = PESTANAS.map((p) => ({ ...p, conteo: p.id === 'todas' ? total : conteo?.[p.id] }));

  function alRegistrar(inc) {
    setRegistrando(false);
    setRegistrada(inc);
    setVersion((v) => v + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Reportes de visitantes, guías e instituciones sobre hitos y tramos de vía (CRUD-13).
          {conteo?.vencidas > 0 && (
            <strong className="ml-1 text-red-700">{conteo.vencidas} activa(s) vencida(s) requieren prórroga o cierre.</strong>
          )}
        </p>
        {esInstitucion && (
          <button type="button" className={estiloBoton} onClick={() => { setRegistrada(null); setRegistrando(true); }}>
            Registrar incidencia
          </button>
        )}
      </div>

      {registrada && (
        <Aviso tipo="ok">
          Reporte N.º {numeroReporte(registrada.num_reporte)} registrado ({ESTADO[registrada.estado].texto.toLowerCase()}).{' '}
          <Link href={`/incidencias/${registrada.num_reporte}${registrada.severidad === 'crítico' ? '?aviso=1' : ''}`} className="font-medium underline">Ver detalle</Link>
          {registrada.severidad === 'crítico' && registrada.estado === 'activo' && ' para avisar por correo a los visitantes afectados (FVA-02).'}
        </Aviso>
      )}

      <Pestanas pestanas={pestanas} porDefecto="todas">
        {(activa) => (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <select aria-label="Filtrar por severidad" className={`${estiloInput} w-48`} value={severidad}
                onChange={(e) => setSeveridad(e.target.value)}>
                <option value="">Todas las severidades</option>
                {Object.entries(SEVERIDAD).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
              </select>
              {(activa === 'todas' || activa === 'activo') && (
                <label className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" checked={soloVencidas} onChange={(e) => setSoloVencidas(e.target.checked)} />
                  Solo vencidas (requieren prórroga o cierre)
                </label>
              )}
            </div>
            <TablaDatos
              url="/api/incidencias" columnas={COLUMNAS} version={version}
              filtros={{
                estado: activa === 'todas' ? '' : activa,
                severidad,
                vencidas: soloVencidas && (activa === 'todas' || activa === 'activo') ? '1' : '',
              }}
              claveFila={(f) => f.num_reporte} ordenInicial="deteccion" dirInicial="desc"
              placeholder="Buscar por N.º, hito, vía, reportante o narrativa…"
              acciones={(f) => (
                <Link href={`/incidencias/${f.num_reporte}`} className={estiloBotonSecundario}>Ver detalle</Link>
              )}
            />
          </div>
        )}
      </Pestanas>

      {registrando && (
        <Modal titulo="Registrar incidencia" onCerrar={() => setRegistrando(false)} ancho="max-w-3xl">
          <FormIncidencia esInstitucion onRegistrado={alRegistrar} onCancelar={() => setRegistrando(false)} />
        </Modal>
      )}
    </div>
  );
}
