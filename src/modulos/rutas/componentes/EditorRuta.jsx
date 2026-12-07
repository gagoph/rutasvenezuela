'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283)
// Editor de rutas (CRUD-06): datos generales, categorías y constructor de itinerario paso a paso.
// Crea rutas fijas; al editar una ruta dinámica también permite cambiar sus preferencias de transporte.
// El nombre y el origen (que sale del primer hito) forman la clave de la ruta y no se cambian al editar.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, Casillas, estiloInput, estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar, conParametros } from '@/lib/cliente';
import { claveDeRuta } from '@/modulos/rutas/clave';

const MODOS = ['a pie', 'bicicleta', 'transporte público', 'vehículo adaptado'];
const claveHito = (h) => [h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito].join('|');

// Convierte la ruta que devuelve GET /api/rutas/detalle al estado del formulario
export function rutaAFormulario(r) {
  return {
    nombre_ruta: r.nombre_ruta, nombre_estado: r.nombre_estado, nombre_municipio: r.nombre_municipio, tipo: r.tipo,
    duracion_estimada: String(r.duracion_estimada), mejor_hora_inicio: r.mejor_hora_inicio,
    nivel_dificultad: String(r.nivel_dificultad), categorias: r.categorias, preferencias: r.preferencias ?? [],
    pasos: r.pasos.map((p) => (p.tipo === 'hito'
      ? { tipo: 'hito', etiqueta: p.nombre, hito: { nombre_estado: p.estado_hito, nombre_municipio: p.municipio_hito, nombre_parroquia: p.parroquia_hito, nombre_hito: p.nombre } }
      : { tipo: 'parada', etiqueta: p.nombre, parada: p.cod_parada })),
  };
}

const VACIO = {
  nombre_ruta: '', duracion_estimada: '60', mejor_hora_inicio: '09:00', nivel_dificultad: '1',
  categorias: [], preferencias: [], pasos: [],
};

export default function EditorRuta({ inicial, tipoInicial = 'fija' }) {
  const router = useRouter();
  const editando = Boolean(inicial);
  const [f, setF] = useState(inicial ?? { ...VACIO, tipo: tipoInicial });
  const esDinamica = f.tipo === 'dinamica' || f.tipo === 'dinámica';
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [nuevoTipo, setNuevoTipo] = useState('hito');
  const [nuevoValor, setNuevoValor] = useState('');
  const hitos = useOpciones('hitos');
  const paradas = useOpciones('paradas');
  const categorias = useOpciones('categorias');
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });

  function agregarPaso() {
    if (!nuevoValor) return;
    if (nuevoTipo === 'hito') {
      const h = hitos.find((x) => claveHito(x) === nuevoValor);
      setF({ ...f, pasos: [...f.pasos, { tipo: 'hito', etiqueta: h.nombre_hito, hito: h }] });
    } else {
      const p = paradas.find((x) => x.cod_terminal === nuevoValor);
      setF({ ...f, pasos: [...f.pasos, { tipo: 'parada', etiqueta: p.nombre, parada: p.cod_terminal }] });
    }
    setNuevoValor('');
  }
  const mover = (i, d) => {
    const pasos = [...f.pasos];
    [pasos[i], pasos[i + d]] = [pasos[i + d], pasos[i]];
    setF({ ...f, pasos });
  };
  const quitar = (i) => setF({ ...f, pasos: f.pasos.filter((_, j) => j !== i) });

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    if (f.pasos.length < 2) return setError('El itinerario necesita al menos dos pasos (origen y destino)');
    if (f.pasos[0].tipo !== 'hito') return setError('El primer paso del itinerario debe ser un hito');
    if (esDinamica && f.preferencias.length === 0) return setError('Seleccione al menos una preferencia de transporte');
    setEnviando(true);
    const cuerpo = {
      nombre_ruta: f.nombre_ruta, tipo: esDinamica ? 'dinamica' : 'fija', duracion_estimada: f.duracion_estimada, mejor_hora_inicio: f.mejor_hora_inicio,
      nivel_dificultad: f.nivel_dificultad, categorias: f.categorias, preferencias: f.preferencias,
      pasos: f.pasos.map((p) => (p.tipo === 'hito' ? { hito: p.hito } : { parada: p.parada })),
    };
    const r = editando
      ? await llamar(conParametros('/api/rutas/detalle', { estado: f.nombre_estado, municipio: f.nombre_municipio, nombre: f.nombre_ruta }), 'PUT', cuerpo)
      : await llamar('/api/rutas', 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    router.push(`/rutas/${encodeURIComponent(claveDeRuta(r.datos))}`);
  }

  const opcionesLista = nuevoTipo === 'hito'
    ? hitos.map((h) => ({ valor: claveHito(h), texto: `${h.nombre_hito} — ${h.nombre_parroquia}, ${h.nombre_municipio} (${h.nombre_estado})` }))
    : paradas.map((p) => ({ valor: p.cod_terminal, texto: `${p.nombre} (${p.modalidad})` }));

  return (
    <form onSubmit={guardar} className="space-y-6">
      <Aviso>{error}</Aviso>
      <section className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre de la ruta" ayuda={editando ? 'El nombre y el origen no se pueden cambiar' : 'Se puede repetir en otro municipio de origen (p. ej. «Centro Histórico»)'}>
          <input className={estiloInput} value={f.nombre_ruta} onChange={cambiar('nombre_ruta')} disabled={editando} required maxLength={150} />
        </Campo>
        <Campo etiqueta="Duración estimada (minutos)"><input type="number" min="1" className={estiloInput} value={f.duracion_estimada} onChange={cambiar('duracion_estimada')} required /></Campo>
        <Campo etiqueta="Mejor hora de inicio"><input type="time" className={estiloInput} value={f.mejor_hora_inicio} onChange={cambiar('mejor_hora_inicio')} required /></Campo>
        <Campo etiqueta="Nivel de dificultad (1 muy fácil – 5 muy difícil)">
          <select className={estiloInput} value={f.nivel_dificultad} onChange={cambiar('nivel_dificultad')}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
        </Campo>
      </section>

      <fieldset className="space-y-1">
        <legend className="text-sm font-medium text-gray-700">Categorías</legend>
        {categorias.length === 0 ? <p className="text-sm text-gray-500">No hay categorías registradas.</p>
          : <Casillas opciones={categorias.map((c) => c.nombre_categoria)} valor={f.categorias} onChange={(v) => setF({ ...f, categorias: v })} />}
      </fieldset>

      {esDinamica && (
        <fieldset className="space-y-1">
          <legend className="text-sm font-medium text-gray-700">Preferencias de transporte</legend>
          <Casillas opciones={MODOS} valor={f.preferencias} onChange={(v) => setF({ ...f, preferencias: v })} />
        </fieldset>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Itinerario</h2>
        <p className="text-sm text-gray-600">El primer paso es siempre un hito y marca el origen de la ruta (su estado y municipio). Solo se ofrecen hitos con acceso a la red vial.</p>
        <ol className="space-y-1">
          {f.pasos.map((p, i) => (
            <li key={`${i}-${p.etiqueta}`} className="flex items-center gap-2 rounded border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900">
              <span className="w-6 text-right font-mono text-gray-500">{i + 1}.</span>
              <span className="rounded bg-gray-100 px-1.5 text-xs text-gray-700">{p.tipo}</span>
              <span className="flex-1">{p.etiqueta}</span>
              <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir" className="px-1.5 disabled:opacity-30">↑</button>
              <button type="button" disabled={i === f.pasos.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar" className="px-1.5 disabled:opacity-30">↓</button>
              <button type="button" onClick={() => quitar(i)} aria-label="Quitar paso" className="px-1.5 text-red-600">✕</button>
            </li>
          ))}
          {f.pasos.length === 0 && <li className="rounded border border-dashed border-gray-300 px-3 py-4 text-center text-sm text-gray-500">Aún no hay pasos</li>}
        </ol>
        <div className="flex flex-wrap items-end gap-2">
          <Campo etiqueta="Tipo de paso">
            <select className={estiloInput} value={nuevoTipo} onChange={(e) => { setNuevoTipo(e.target.value); setNuevoValor(''); }}>
              <option value="hito">Hito</option><option value="parada">Parada de transporte</option>
            </select>
          </Campo>
          <Campo etiqueta={nuevoTipo === 'hito' ? 'Hito' : 'Parada'} className="min-w-72 flex-1">
            <select className={estiloInput} value={nuevoValor} onChange={(e) => setNuevoValor(e.target.value)}>
              <option value="">— Seleccione —</option>
              {opcionesLista.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
            </select>
          </Campo>
          <button type="button" onClick={agregarPaso} disabled={!nuevoValor} className={estiloBotonSecundario}>Agregar paso</button>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()} className={estiloBotonSecundario}>Cancelar</button>
        <button type="submit" disabled={enviando} className={estiloBoton}>{enviando ? 'Guardando…' : 'Guardar ruta'}</button>
      </div>
    </form>
  );
}
