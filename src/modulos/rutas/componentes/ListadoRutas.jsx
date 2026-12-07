'use client';
// Responsable: Andrés Castellanos — CRUD-06: listado de rutas fijas y dinámicas
import Link from 'next/link';
import { useState } from 'react';
import TablaDatos from '@/components/ui/TablaDatos';
import useOpciones from '@/components/ui/useOpciones';
import { estiloBoton, estiloInput } from '@/components/ui/Formulario';
import { claveDeRuta } from '@/modulos/rutas/clave';

const COLUMNAS = [
  { clave: 'nombre_ruta', titulo: 'Ruta', render: (f) => (
    <Link href={`/rutas/${encodeURIComponent(claveDeRuta(f))}`} className="font-medium text-blue-700 hover:underline">{f.nombre_ruta}</Link>) },
  { clave: 'tipo', titulo: 'Tipo' },
  { clave: 'nombre_estado', titulo: 'Estado de origen' },
  { clave: 'nombre_municipio', titulo: 'Municipio de origen' },
  { clave: 'duracion_estimada', titulo: 'Duración', render: (f) => `${f.duracion_estimada} min` },
  { clave: 'mejor_hora_inicio', titulo: 'Mejor hora' },
  { clave: 'nivel_dificultad', titulo: 'Dificultad', render: (f) => `${f.nivel_dificultad} / 5` },
  { clave: 'pasos', titulo: 'Pasos' },
  { clave: 'categorias', titulo: 'Categorías', ordenable: false },
];

export default function ListadoRutas() {
  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState('');
  const [categoria, setCategoria] = useState('');
  const territorio = useOpciones('territorio');
  const categorias = useOpciones('categorias');
  const estados = [...new Set(territorio.map((t) => t.nombre_estado))];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-600">Rutas fijas curadas por expertos y rutas dinámicas creadas por visitantes (CRUD-06).</p>
        </div>
        <div className="flex gap-2">
          <Link href="/rutas/recomendador" className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-50">Recomendador</Link>
          <Link href="/rutas/nueva" className={estiloBoton}>Nueva ruta fija</Link>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <select aria-label="Tipo de ruta" className={`${estiloInput} w-44`} value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Fijas y dinámicas</option><option value="fija">Solo fijas</option><option value="dinamica">Solo dinámicas</option>
        </select>
        <select aria-label="Estado de origen" className={`${estiloInput} w-52`} value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {estados.map((e) => <option key={e}>{e}</option>)}
        </select>
        <select aria-label="Categoría" className={`${estiloInput} w-48`} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c.nombre_categoria}>{c.nombre_categoria}</option>)}
        </select>
      </div>
      <TablaDatos url="/api/rutas" columnas={COLUMNAS} filtros={{ tipo, estado, categoria }} ordenInicial="nombre_estado"
        claveFila={claveDeRuta} placeholder="Buscar por nombre, estado o municipio…" />
    </div>
  );
}
