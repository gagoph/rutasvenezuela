'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// G-01 "Rutas a las que estoy adscrito" (relación adscrito guía–ruta, CRUD-09).
// El guía agrega rutas fijas (las dinámicas son de cada visitante) y quita las que ya no trabaja.
// Si dirige una experiencia en esa ruta, la base no deja quitarla (R51) y se muestra su mensaje.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Aviso from '@/components/ui/Aviso';
import Modal from '@/components/ui/Modal';
import { Campo, estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar, conParametros } from '@/lib/cliente';
import { claveDeRuta } from '@/modulos/rutas/clave';
import Seccion from './Seccion';

const URL_API = '/api/perfil/adscripciones';
const region = (r) => `${r.nombre_municipio}, ${r.nombre_estado}`;

export default function AdscripcionesGuia() {
  const [datos, setDatos] = useState(null);
  const [version, setVersion] = useState(0);
  const [elegida, setElegida] = useState('');
  const [quitar, setQuitar] = useState(null); // ruta a confirmar
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    llamar(URL_API).then((r) => {
      if (r.ok) setDatos(r.datos);
      else setError(r.error);
    });
  }, [version]);

  async function agregar(e) {
    e.preventDefault();
    setMensaje(null);
    const ruta = datos.disponibles[Number(elegida)];
    if (!ruta) return setError('Seleccione una ruta');
    const r = await llamar(URL_API, 'POST', ruta);
    if (!r.ok) return setError(r.error);
    setError(null);
    setElegida('');
    setMensaje(`Ahora está adscrito a «${ruta.nombre_ruta}» (${region(ruta)}).`);
    setVersion((v) => v + 1);
  }

  async function confirmarQuitar() {
    const ruta = quitar;
    const r = await llamar(conParametros(URL_API, {
      estado: ruta.nombre_estado, municipio: ruta.nombre_municipio, nombre: ruta.nombre_ruta,
    }), 'DELETE');
    setQuitar(null);
    if (!r.ok) { setMensaje(null); return setError(r.error); }
    setError(null);
    setMensaje(`Ya no está adscrito a «${ruta.nombre_ruta}» (${region(ruta)}).`);
    setVersion((v) => v + 1);
  }

  return (
    <Seccion titulo="Rutas a las que estoy adscrito"
      descripcion="Son las rutas donde trabaja: aparecen en la ficha de la ruta y en la hoja de ruta de los visitantes. Para dirigir una experiencia en una ruta debe estar adscrito a ella (Restricción 51).">
      <div className="space-y-3">
        <Aviso>{error}</Aviso>
        <Aviso tipo="ok">{mensaje}</Aviso>

        {!datos ? (
          <p className="text-sm text-gray-500">{error ? '' : 'Cargando…'}</p>
        ) : datos.adscritas.length === 0 ? (
          <p className="text-sm text-gray-500">Todavía no está adscrito a ninguna ruta.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Ruta</th>
                  <th className="py-2 pr-3 font-medium">Región de origen</th>
                  <th className="py-2 pr-3 font-medium">Tipo</th>
                  <th className="py-2 pr-3 text-right font-medium">Guías adscritos</th>
                  <th className="py-2 pr-3 font-medium">Experiencias que dirijo aquí</th>
                  <th className="py-2 font-medium"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {datos.adscritas.map((r) => (
                  <tr key={`${r.nombre_estado}|${r.nombre_municipio}|${r.nombre_ruta}`}>
                    <td className="py-2 pr-3">
                      <Link href={`/rutas/${encodeURIComponent(claveDeRuta(r))}`} className="text-blue-700 hover:underline">
                        {r.nombre_ruta}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 text-gray-700">{region(r)}</td>
                    <td className="py-2 pr-3 text-gray-700">{r.fija ? 'fija' : 'dinámica'}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{r.guias}</td>
                    <td className="py-2 pr-3 text-gray-700">{r.experiencias.length ? r.experiencias.join(', ') : '—'}</td>
                    <td className="py-2 text-right">
                      <button type="button" className={estiloBotonSecundario}
                        onClick={() => { setMensaje(null); setError(null); setQuitar(r); }}>Quitar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {datos && (
          <form onSubmit={agregar} className="flex flex-wrap items-end gap-2 border-t border-gray-100 pt-3">
            <Campo etiqueta="Adscribirme a otra ruta fija" className="min-w-64 flex-1">
              <select className={estiloInput} value={elegida} onChange={(e) => setElegida(e.target.value)}
                disabled={datos.disponibles.length === 0}>
                <option value="">
                  {datos.disponibles.length ? '— Seleccione una ruta —' : 'Ya está adscrito a todas las rutas fijas'}
                </option>
                {datos.disponibles.map((r, i) => (
                  <option key={`${r.nombre_estado}|${r.nombre_municipio}|${r.nombre_ruta}`} value={i}>
                    {r.nombre_ruta} · {region(r)}
                  </option>
                ))}
              </select>
            </Campo>
            <button type="submit" className={estiloBoton} disabled={elegida === ''}>Agregar</button>
          </form>
        )}
      </div>

      {quitar && (
        <Modal titulo="Dejar una ruta" onCerrar={() => setQuitar(null)} ancho="max-w-md">
          <div className="space-y-4">
            <p className="text-sm">
              ¿Dejar de estar adscrito a <strong>{quitar.nombre_ruta}</strong> ({region(quitar)})?
              {quitar.experiencias.length > 0 && (
                <> Dirige {quitar.experiencias.length === 1 ? 'la experiencia' : 'las experiencias'}{' '}
                  <strong>{quitar.experiencias.join(', ')}</strong> en esta ruta, así que la base no lo permitirá (Restricción 51).</>
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setQuitar(null)}>Cancelar</button>
              <button type="button" className={estiloBotonPeligro} onClick={confirmarQuitar}>Quitar</button>
            </div>
          </div>
        </Modal>
      )}
    </Seccion>
  );
}
