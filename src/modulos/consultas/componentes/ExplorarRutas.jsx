'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-01 Explorar rutas (Consulta 2 / REQ-CON-02): rutas por región y categoría.
// Filtros: estado y municipio de origen, categoría, tipo (fija o dinámica), dificultad y duración máxima.
// Los resuelve fn_rutas_por_region (07, paso 10); la tabla (TablaDatos de Andrés) agrega paginado,
// búsqueda (ruta, región, categoría o guía) y orden por columnas en el servidor.
// El nombre de una ruta solo es único dentro de su municipio de origen: por eso siempre se muestra
// con su origen (hay tres "Centro Histórico").
import { useState } from 'react';
import Link from 'next/link';
import TablaDatos from '@/components/ui/TablaDatos';
import useOpciones from '@/components/ui/useOpciones';
import { CalificacionEstrellas } from '@/components/ui/dominio/CalificacionEstrellas';
import { IndiceSeguridad } from '@/components/ui/dominio/IndiceSeguridad';
import { IndicadorDificultad } from '@/components/ui/dominio/IndicadorDificultad';
import { Campo, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { claveDeRuta } from '@/modulos/rutas/clave';
import { decimal, duracion } from './formato';

const SIN_FILTROS = { estado: '', municipio: '', categoria: '', tipo: '', dificultad: '', duracion_max: '' };

const DURACIONES = [
  { valor: '60', texto: 'Hasta 1 h' },
  { valor: '90', texto: 'Hasta 1 h 30 min' },
  { valor: '120', texto: 'Hasta 2 h' },
  { valor: '180', texto: 'Hasta 3 h' },
  { valor: '240', texto: 'Hasta 4 h' },
];

const COLUMNAS = [
  {
    clave: 'nombre_ruta', titulo: 'Ruta',
    render: (f) => (
      <span className="block min-w-48">
        <Link href={`/rutas/${encodeURIComponent(claveDeRuta(f))}`} className="font-medium text-blue-700 hover:underline">
          {f.nombre_ruta}
        </Link>
        <span className="block text-xs text-gray-500">{f.nombre_municipio}, {f.nombre_estado}</span>
      </span>
    ),
  },
  {
    clave: 'tipo', titulo: 'Tipo',
    render: (f) => (
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${f.tipo === 'fija' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
        {f.tipo === 'fija' ? 'Fija' : 'Dinámica'}
      </span>
    ),
  },
  { clave: 'categorias', titulo: 'Categorías', render: (f) => f.categorias ?? <span className="text-gray-400">—</span> },
  {
    clave: 'duracion_estimada', titulo: 'Duración',
    render: (f) => <span className="whitespace-nowrap">{duracion(f.duracion_estimada)}</span>,
  },
  { clave: 'nivel_dificultad', titulo: 'Dificultad', render: (f) => <IndicadorDificultad nivel={f.nivel_dificultad} /> },
  { clave: 'mejor_hora_inicio', titulo: 'Mejor hora de inicio' },
  {
    clave: 'pasos', titulo: 'Pasos',
    render: (f) => <span className="whitespace-nowrap">{f.pasos} <span className="text-xs text-gray-500">({f.hitos} {f.hitos === 1 ? 'hito' : 'hitos'})</span></span>,
  },
  {
    clave: 'guias', titulo: 'Guías adscritos',
    render: (f) => (f.guias ? <span className="block min-w-40">{f.guias}</span> : <span className="text-gray-400">Sin guías</span>),
  },
  {
    clave: 'calificacion', titulo: 'Calificación',
    render: (f) => (f.calificacion === null ? <span className="text-xs text-gray-400">Sin evaluaciones</span> : (
      <span className="whitespace-nowrap" title={`${f.total_evaluaciones} evaluación(es) de recorridos completados`}>
        <CalificacionEstrellas valor={Number(f.calificacion)} tamano={14} />{' '}
        <span className="text-xs tabular-nums text-gray-600">{decimal(f.calificacion)} ({f.total_evaluaciones})</span>
      </span>
    )),
  },
  {
    clave: 'seguridad', titulo: 'Seguridad percibida',
    render: (f) => (f.seguridad === null ? <span className="text-xs text-gray-400">—</span> : (
      <span className="whitespace-nowrap">
        <IndiceSeguridad valor={Number(f.seguridad)} tamano={14} />{' '}
        <span className="text-xs tabular-nums text-gray-600">{decimal(f.seguridad)}</span>
      </span>
    )),
  },
];

export default function ExplorarRutas() {
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const territorio = useOpciones('territorio');
  const categorias = useOpciones('categorias');

  const estados = [...new Set(territorio.map((t) => t.nombre_estado))];
  const municipios = territorio.filter((t) => t.nombre_estado === filtros.estado).map((t) => t.nombre_municipio);
  const hayFiltros = Object.values(filtros).some(Boolean);

  const cambiar = (campo) => (e) => {
    const valor = e.target.value;
    // Al cambiar de estado, el municipio elegido ya no aplica
    setFiltros((f) => ({ ...f, [campo]: valor, ...(campo === 'estado' ? { municipio: '' } : {}) }));
  };

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Campo etiqueta="Estado de origen">
            <select className={estiloInput} value={filtros.estado} onChange={cambiar('estado')}>
              <option value="">Todos</option>
              {estados.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Municipio de origen">
            <select className={estiloInput} value={filtros.municipio} onChange={cambiar('municipio')} disabled={!filtros.estado}>
              <option value="">Todos</option>
              {municipios.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Categoría">
            <select className={estiloInput} value={filtros.categoria} onChange={cambiar('categoria')}>
              <option value="">Todas</option>
              {categorias.map((c) => <option key={c.nombre_categoria}>{c.nombre_categoria}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Tipo">
            <select className={estiloInput} value={filtros.tipo} onChange={cambiar('tipo')}>
              <option value="">Fijas y dinámicas</option>
              <option value="fija">Solo fijas</option>
              <option value="dinamica">Solo dinámicas</option>
            </select>
          </Campo>
          <Campo etiqueta="Dificultad">
            <select className={estiloInput} value={filtros.dificultad} onChange={cambiar('dificultad')}>
              <option value="">Cualquiera</option>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} de 5</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Duración máxima">
            <select className={estiloInput} value={filtros.duracion_max} onChange={cambiar('duracion_max')}>
              <option value="">Sin límite</option>
              {DURACIONES.map((d) => <option key={d.valor} value={d.valor}>{d.texto}</option>)}
            </select>
          </Campo>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gray-500">
            El nombre de una ruta solo es único dentro de su municipio de origen. La calificación y la seguridad
            son el promedio de las evaluaciones de recorridos completados.
          </p>
          {hayFiltros && (
            <button type="button" className={estiloBotonSecundario} onClick={() => setFiltros(SIN_FILTROS)}>
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      <TablaDatos url="/api/consultas/rutas-por-region" columnas={COLUMNAS} filtros={filtros}
        claveFila={claveDeRuta} placeholder="Buscar por ruta, región, categoría o guía…" />
    </div>
  );
}
