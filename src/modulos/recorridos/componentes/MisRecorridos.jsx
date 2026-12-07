'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-05 Mis recorridos y visitas (CRUD-14). Dos pestañas con su conteo:
//   Recorridos: iniciar (o registrar uno pasado), finalizar, evaluar (V-06) y eliminar.
//   Visitas a hitos: registrar, evaluar (V-06) y eliminar.
// Tablas con paginado, búsqueda y orden en el servidor (TablaDatos de Andrés). Cada pestaña lleva su `key`
// para que React no reutilice la tabla de la otra (sus filas no tienen las mismas columnas).
// Al eliminar un recorrido o una visita evaluados, su evaluación se borra con él (ON DELETE CASCADE).
// ?hito=estado|municipio|parroquia|hito (desde la ficha de hito, V-03) abre "Registrar visita" con ese hito.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TablaDatos from '@/components/ui/TablaDatos';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import { Pestanas } from '@/components/ui/Pestanas';
import { ChipEstado } from '@/components/ui/ChipEstado';
import { Campo, estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import FormRecorrido from './FormRecorrido';
import FormVisita from './FormVisita';
import { ESTADO_RECORRIDO, ahoraLocal, fechaCorta } from './formato';

const enlaceEvaluado = (f) => (
  <Link href="/evaluaciones" className="text-sm font-medium text-green-700 hover:underline"
    aria-label={`Evaluado con ${f.calificacion} de 5 estrellas (reseña N.º ${f.cod_resena})`}>
    Evaluado ★{f.calificacion}
  </Link>
);

const COLUMNAS_RECORRIDOS = [
  {
    clave: 'ruta', titulo: 'Ruta',
    render: (f) => (
      <span>
        <span className="font-medium">{f.nombre_ruta}</span>
        <span className="block text-xs text-gray-500">{f.nombre_municipio}, {f.nombre_estado}</span>
      </span>
    ),
  },
  { clave: 'inicio', titulo: 'Inicio', render: (f) => fechaCorta(f.inicio) },
  { clave: 'fin', titulo: 'Fin', render: (f) => fechaCorta(f.fin) },
  {
    clave: 'estado', titulo: 'Estado',
    render: (f) => {
      const estado = ESTADO_RECORRIDO[f.estado];
      return estado ? <ChipEstado estado={estado.color}>{estado.texto}</ChipEstado> : null;
    },
  },
];

const COLUMNAS_VISITAS = [
  { clave: 'hito', titulo: 'Hito', render: (f) => <span className="font-medium">{f.nombre_hito}</span> },
  { clave: 'lugar', titulo: 'Lugar', render: (f) => `${f.nombre_parroquia}, ${f.nombre_municipio} (${f.nombre_estado})` },
  { clave: 'fecha', titulo: 'Fecha y hora de la visita', render: (f) => fechaCorta(f.fecha) },
];

export default function MisRecorridos({ hitoInicial = null }) {
  const [version, setVersion] = useState(0);
  const [conteo, setConteo] = useState(null);
  // { tipo: 'iniciar' | 'visita' | 'finalizar' | 'eliminar', fila?, clase?, hito? }
  const [modal, setModal] = useState(hitoInicial ? { tipo: 'visita', hito: hitoInicial } : null);
  const [fin, setFin] = useState('');
  const [errorModal, setErrorModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    let activo = true;
    fetch('/api/recorridos?tamano=1')
      .then((r) => r.json())
      .then((d) => activo && d.conteo && setConteo(d.conteo))
      .catch(() => {});
    return () => { activo = false; };
  }, [version]);

  const pestanas = [
    { id: 'recorridos', etiqueta: 'Recorridos', conteo: conteo?.recorridos },
    { id: 'visitas', etiqueta: 'Visitas a hitos', conteo: conteo?.visitas },
  ];

  function abrir(tipo, extra = {}) {
    setMensaje(null);
    setErrorModal(null);
    setFin('');
    setModal({ tipo, ...extra });
  }
  function terminar(texto) {
    setModal(null);
    setMensaje(texto);
    setVersion((v) => v + 1);
  }

  async function finalizar(e) {
    e.preventDefault();
    const { fila } = modal;
    const r = await llamar(`/api/recorridos/${fila.clave}`, 'PATCH', fin ? { fin } : undefined);
    if (!r.ok) return setErrorModal(r.error);
    terminar(`Recorrido de ${fila.nombre_ruta} finalizado el ${fechaCorta(r.datos.fin)}. Ya lo puedes evaluar.`);
  }

  async function eliminar() {
    const { fila, clase } = modal;
    const url = clase === 'recorrido' ? `/api/recorridos/${fila.clave}` : `/api/visitas/${fila.clave}`;
    const r = await llamar(url, 'DELETE');
    if (!r.ok) return setErrorModal(r.error);
    const nombre = clase === 'recorrido' ? `El recorrido de ${fila.nombre_ruta}` : `La visita a ${fila.nombre_hito}`;
    terminar(`${nombre} se eliminó${r.datos.evaluacion_eliminada ? `, junto con su evaluación (reseña N.º ${r.datos.evaluacion_eliminada})` : ''}.`);
  }

  const accionesRecorrido = (f) => (
    <span className="flex items-center gap-2">
      {f.estado === 'en curso' && (
        <button type="button" className={estiloBoton} onClick={() => abrir('finalizar', { fila: f })}>Finalizar</button>
      )}
      {f.estado === 'completado' && !f.cod_resena && (
        <Link href={`/evaluaciones/nueva?recorrido=${f.clave}`} className={estiloBoton}>Evaluar</Link>
      )}
      {f.cod_resena && enlaceEvaluado(f)}
      <button type="button" className={estiloBotonSecundario} onClick={() => abrir('eliminar', { fila: f, clase: 'recorrido' })}>
        Eliminar
      </button>
    </span>
  );

  const accionesVisita = (f) => (
    <span className="flex items-center gap-2">
      {f.cod_resena ? enlaceEvaluado(f) : (
        <Link href={`/evaluaciones/nueva?visita=${f.clave}`} className={estiloBoton}>Evaluar</Link>
      )}
      <button type="button" className={estiloBotonSecundario} onClick={() => abrir('eliminar', { fila: f, clase: 'visita' })}>
        Eliminar
      </button>
    </span>
  );

  return (
    <div className="space-y-4">
      <Aviso tipo="info">
        Solo puedes evaluar recorridos completados o visitas registradas, una vez por cada uno.
      </Aviso>
      {mensaje && <Aviso tipo="ok">{mensaje}</Aviso>}

      <Pestanas pestanas={pestanas} porDefecto="recorridos">
        {(activa) => activa === 'recorridos' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                Un recorrido está <strong>completado</strong> cuando tiene fecha y hora de fin.
                {conteo?.en_curso > 0 && ` Tienes ${conteo.en_curso} en curso.`}
              </p>
              <button type="button" className={estiloBoton} onClick={() => abrir('iniciar')}>Iniciar recorrido</button>
            </div>
            <TablaDatos
              key="recorridos" url="/api/recorridos" columnas={COLUMNAS_RECORRIDOS} version={version}
              claveFila={(f) => f.clave} ordenInicial="inicio" dirInicial="desc"
              placeholder="Buscar por ruta, municipio o estado…" acciones={accionesRecorrido}
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">Registra tu paso por un hito para poder evaluarlo, aunque no sigas una ruta.</p>
              <button type="button" className={estiloBoton} onClick={() => abrir('visita')}>Registrar visita</button>
            </div>
            <TablaDatos
              key="visitas" url="/api/visitas" columnas={COLUMNAS_VISITAS} version={version}
              claveFila={(f) => f.clave} ordenInicial="fecha" dirInicial="desc"
              placeholder="Buscar por hito, parroquia, municipio o estado…" acciones={accionesVisita}
            />
          </div>
        )}
      </Pestanas>

      {modal?.tipo === 'iniciar' && (
        <Modal titulo="Iniciar recorrido" onCerrar={() => setModal(null)}>
          <FormRecorrido onCancelar={() => setModal(null)}
            onGuardado={(r) => terminar(r.estado === 'en curso'
              ? `Recorrido de ${r.nombre_ruta} iniciado el ${fechaCorta(r.inicio)}. Finalízalo cuando termines.`
              : `Recorrido de ${r.nombre_ruta} registrado como completado. Ya lo puedes evaluar.`)} />
        </Modal>
      )}

      {modal?.tipo === 'visita' && (
        <Modal titulo="Registrar visita" onCerrar={() => setModal(null)}>
          <FormVisita hitoInicial={modal.hito} onCancelar={() => setModal(null)}
            onGuardado={(v) => terminar(`Visita a ${v.nombre_hito} registrada el ${fechaCorta(v.fecha)}. Ya la puedes evaluar.`)} />
        </Modal>
      )}

      {modal?.tipo === 'finalizar' && (
        <Modal titulo="Finalizar recorrido" onCerrar={() => setModal(null)} ancho="max-w-lg">
          <form onSubmit={finalizar} className="space-y-4">
            <p className="text-sm text-gray-700">
              {modal.fila.nombre_ruta}, iniciado el {fechaCorta(modal.fila.inicio)}.
            </p>
            <Campo etiqueta="Fecha y hora de fin (opcional)"
              ayuda="Si la dejas vacía, termina ahora. Debe ser posterior al inicio (R25) y no en el futuro.">
              <input type="datetime-local" className={estiloInput} value={fin} max={ahoraLocal()}
                min={modal.fila.inicio.replace(' ', 'T')} onChange={(e) => setFin(e.target.value)} />
            </Campo>
            <Aviso>{errorModal}</Aviso>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className={estiloBoton}>{fin ? 'Finalizar' : 'Finalizar ahora'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal?.tipo === 'eliminar' && (
        <Modal titulo={modal.clase === 'recorrido' ? 'Eliminar recorrido' : 'Eliminar visita'} onCerrar={() => setModal(null)} ancho="max-w-lg">
          <div className="space-y-4">
            <p className="text-sm text-gray-800">
              {modal.clase === 'recorrido'
                ? `¿Eliminar el recorrido de ${modal.fila.nombre_ruta} iniciado el ${fechaCorta(modal.fila.inicio)}?`
                : `¿Eliminar la visita a ${modal.fila.nombre_hito} del ${fechaCorta(modal.fila.fecha)}?`}
              {' '}Esta acción no se puede deshacer.
            </p>
            {modal.fila.cod_resena && (
              <Aviso tipo="error">
                También se eliminará su evaluación (reseña N.º {modal.fila.cod_resena}, ★{modal.fila.calificacion}).
              </Aviso>
            )}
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
