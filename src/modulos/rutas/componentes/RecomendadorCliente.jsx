'use client';
// Responsable: Andrés Castellanos — REQ-CON-08: recomendación inteligente de rutas fijas
import Link from 'next/link';
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, Casillas, estiloBoton, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import { claveDeRuta } from '@/modulos/rutas/clave';

const hoy = () => new Date().toISOString().slice(0, 10);

export default function RecomendadorCliente({ volverA = '/consultas/rutas-por-region' }) {
  const categorias = useOpciones('categorias');
  const [f, setF] = useState({ minutos: '120', hora: '09:00', fecha: hoy(), categorias: [], tipo_documento: '', num_documento: '' });
  const [estado, setEstado] = useState({ buscado: false, filas: [], error: null, cargando: false });
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });

  async function buscar(e) {
    e.preventDefault();
    setEstado({ buscado: false, filas: [], error: null, cargando: true });
    const r = await llamar('/api/rutas/recomendar', 'POST', f);
    setEstado({ buscado: true, filas: r.ok ? r.datos : [], error: r.ok ? null : r.error, cargando: false });
  }

  return (
    <div className="space-y-5">
      <p className="text-sm">
        <Link href={volverA} className="text-blue-700 hover:underline">
          ← {volverA === '/rutas' ? 'Rutas' : 'Explorar rutas'}
        </Link>
      </p>
      <div>
        <h2 className="text-seccion text-texto">Recomendador de recorridos</h2>
        <p className="text-sm text-gray-600">Sugiere rutas fijas según su tiempo, sus intereses, la hora de inicio y su perfil de accesibilidad (REQ-CON-08).</p>
      </div>
      <form onSubmit={buscar} className="space-y-4 rounded border border-gray-200 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo etiqueta="Tiempo disponible (minutos)"><input type="number" min="1" className={estiloInput} value={f.minutos} onChange={cambiar('minutos')} required /></Campo>
          <Campo etiqueta="Fecha"><input type="date" className={estiloInput} value={f.fecha} onChange={cambiar('fecha')} required /></Campo>
          <Campo etiqueta="Hora de inicio deseada"><input type="time" className={estiloInput} value={f.hora} onChange={cambiar('hora')} required /></Campo>
        </div>
        <fieldset className="space-y-1">
          <legend className="text-sm font-medium text-gray-700">Intereses (puede elegir varios; ninguno = todos)</legend>
          <Casillas opciones={categorias.map((c) => c.nombre_categoria)} valor={f.categorias} onChange={(v) => setF({ ...f, categorias: v })} />
        </fieldset>
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-medium text-gray-700">Su perfil de accesibilidad (opcional)</legend>
          <Campo etiqueta="Tipo de documento" ayuda="Si tiene accesibilidad física registrada se excluyen las rutas con escalinatas o paradas sin accesibilidad">
            <select className={estiloInput} value={f.tipo_documento} onChange={cambiar('tipo_documento')}>
              <option value="">— No indicar —</option><option>cédula</option><option>pasaporte</option>
            </select>
          </Campo>
          <Campo etiqueta="Número de documento"><input className={estiloInput} value={f.num_documento} onChange={cambiar('num_documento')} disabled={!f.tipo_documento} /></Campo>
        </fieldset>
        <button className={estiloBoton} disabled={estado.cargando}>{estado.cargando ? 'Buscando…' : 'Recomendar rutas'}</button>
      </form>

      <Aviso>{estado.error}</Aviso>
      {estado.buscado && !estado.error && (estado.filas.length === 0
        ? <Aviso tipo="info">Ninguna ruta cumple esas condiciones. Pruebe con más tiempo, otra hora u otra fecha: los hitos deben estar abiertos a la hora elegida.</Aviso>
        : (
          <ol className="space-y-2">
            {estado.filas.map((r, i) => (
              <li key={claveDeRuta(r)} className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-200 px-4 py-3">
                <div>
                  <Link href={`/rutas/${encodeURIComponent(claveDeRuta(r))}`} className="font-medium text-blue-700 hover:underline">{i + 1}. {r.nombre_ruta}</Link>
                  <p className="text-sm text-gray-600">{r.nombre_municipio}, {r.nombre_estado} · {r.duracion_estimada} min · mejor hora {String(r.mejor_hora_inicio).slice(0, 5)}</p>
                </div>
                <div className="text-right text-sm text-gray-700">
                  <p>{r.minutos_de_diferencia === 0 ? 'Justo a su hora' : `${r.minutos_de_diferencia} min de diferencia`}</p>
                  <p>{r.calificacion_promedio ? `★ ${r.calificacion_promedio} / 5` : 'sin evaluaciones'}</p>
                </div>
              </li>
            ))}
          </ol>))}
    </div>
  );
}
