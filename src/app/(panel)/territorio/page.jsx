'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — I-01 Delimitación territorial (REQ-CRUD-01)
import { useEffect, useState, useCallback } from 'react';
import Modal from '@/components/ui/Modal';
import Aviso from '@/components/ui/Aviso';
import {
  Campo,
  estiloBoton,
  estiloBotonPeligro,
  estiloBotonSecundario,
  estiloInput,
} from '@/components/ui/Formulario';
import { llamar, conParametros } from '@/lib/cliente';

export default function PaginaTerritorio() {
  const [estados, setEstados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [abiertos, setAbiertos] = useState({});
  const [modal, setModal] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    const r = await llamar('/api/territorio');
    if (!r.ok) {
      setError(r.error);
      setCargando(false);
      return;
    }
    setEstados(r.datos.estados ?? []);
    // Expandir todos al cargar por primera vez
    setAbiertos((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      const inicial = {};
      for (const e of r.datos.estados ?? []) {
        inicial[`e:${e.nombre_estado}`] = true;
        for (const m of e.municipios) inicial[`m:${e.nombre_estado}|${m.nombre_municipio}`] = true;
      }
      return inicial;
    });
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const alternar = (clave) => setAbiertos((a) => ({ ...a, [clave]: !a[clave] }));

  const termino = buscar.trim().toLowerCase();
  const estadosFiltrados = estados
    .map((e) => {
      if (!termino) return e;
      const coincideEstado = e.nombre_estado.toLowerCase().includes(termino);
      const muns = e.municipios
        .map((m) => {
          const coincideMun = coincideEstado || m.nombre_municipio.toLowerCase().includes(termino);
          const pars = coincideMun
            ? m.parroquias
            : m.parroquias.filter((p) => p.nombre_parroquia.toLowerCase().includes(termino));
          if (!coincideMun && pars.length === 0) return null;
          return { ...m, parroquias: pars };
        })
        .filter(Boolean);
      if (!coincideEstado && muns.length === 0) return null;
      return { ...e, municipios: muns };
    })
    .filter(Boolean);

  const abrirModal = (config) => {
    setMensaje(null);
    setModal({ ...config, enviando: false, error: null });
  };

  async function guardarCreacion(e) {
    e.preventDefault();
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const r = await llamar('/api/territorio', 'POST', {
      nivel: modal.nivel,
      nombre_estado: modal.nombre_estado,
      nombre_municipio: modal.nombre_municipio,
      nombre_parroquia: modal.nombre_parroquia,
    });
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    setModal(null);
    setMensaje(r.datos.mensaje);
    cargar();
  }

  async function guardarRenombre(e) {
    e.preventDefault();
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const r = await llamar('/api/territorio', 'PUT', {
      nivel: modal.nivel,
      nombre_estado: modal.nombre_estado,
      nombre_municipio: modal.nombre_municipio,
      nombre_parroquia: modal.nombre_parroquia,
      nuevo_nombre: modal.nuevo_nombre,
    });
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    setModal(null);
    setMensaje(r.datos.mensaje);
    cargar();
  }

  async function confirmarEliminacion() {
    setModal((m) => ({ ...m, enviando: true, error: null }));
    const url = conParametros('/api/territorio', {
      nivel: modal.nivel,
      estado: modal.nombre_estado,
      municipio: modal.nombre_municipio,
      parroquia: modal.nombre_parroquia,
    });
    const r = await llamar(url, 'DELETE');
    if (!r.ok) return setModal((m) => ({ ...m, enviando: false, error: r.error }));
    setModal(null);
    setMensaje(r.datos.mensaje);
    cargar();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Jerarquía Estado → Municipio → Parroquia (REQ-CRUD-01). Permite nombres homónimos en distintas jurisdicciones.
        </p>
        <button
          type="button"
          className={estiloBoton}
          onClick={() =>
            abrirModal({
              tipo: 'crear',
              nivel: 'estado',
              nombre_estado: '',
              nombre_municipio: '',
              nombre_parroquia: '',
            })
          }
        >
          + Nuevo estado
        </button>
      </div>

      <Aviso tipo="ok">{mensaje}</Aviso>
      <Aviso>{error}</Aviso>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar estado, municipio o parroquia…"
          aria-label="Buscar delimitación territorial"
          className="w-80 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900"
        />
        <span className="text-xs text-gray-500">
          {estados.length} estado(s) registrado(s)
        </span>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
        {cargando && <p className="p-6 text-center text-sm text-gray-500">Cargando árbol territorial…</p>}
        {!cargando && estadosFiltrados.length === 0 && (
          <p className="p-6 text-center text-sm text-gray-500">Sin resultados</p>
        )}

        {estadosFiltrados.map((est) => {
          const claveE = `e:${est.nombre_estado}`;
          const abiertoE = !!abiertos[claveE];
          return (
            <div key={est.nombre_estado} className="p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => alternar(claveE)}
                  className="flex items-center gap-2 text-left font-semibold text-gray-900 hover:text-blue-700"
                >
                  <span className="w-4 text-xs text-gray-500">{abiertoE ? '▾' : '▸'}</span>
                  <span>{est.nombre_estado}</span>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    ESTADO
                  </span>
                  <span className="text-xs font-normal text-gray-500">
                    ({est.municipios.length} municipio{est.municipios.length === 1 ? '' : 's'})
                  </span>
                </button>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    className={estiloBotonSecundario}
                    onClick={() =>
                      abrirModal({
                        tipo: 'crear',
                        nivel: 'municipio',
                        nombre_estado: est.nombre_estado,
                        nombre_municipio: '',
                        nombre_parroquia: '',
                      })
                    }
                  >
                    + Municipio
                  </button>
                  <button
                    type="button"
                    className={estiloBotonSecundario}
                    onClick={() =>
                      abrirModal({
                        tipo: 'editar',
                        nivel: 'estado',
                        nombre_estado: est.nombre_estado,
                        nuevo_nombre: est.nombre_estado,
                      })
                    }
                  >
                    Renombrar
                  </button>
                  <button
                    type="button"
                    className={estiloBotonPeligro}
                    onClick={() =>
                      abrirModal({
                        tipo: 'eliminar',
                        nivel: 'estado',
                        nombre_estado: est.nombre_estado,
                        etiqueta: `el estado "${est.nombre_estado}"`,
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
              </div>

              {abiertoE && (
                <div className="mt-2 ml-6 space-y-2 border-l border-gray-200 pl-3">
                  {est.municipios.map((mun) => {
                    const claveM = `m:${est.nombre_estado}|${mun.nombre_municipio}`;
                    const abiertoM = !!abiertos[claveM];
                    return (
                      <div key={claveM} className="rounded bg-gray-50/70 p-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => alternar(claveM)}
                            className="flex items-center gap-2 text-left text-sm font-medium text-gray-800 hover:text-blue-700"
                          >
                            <span className="w-4 text-xs text-gray-500">{abiertoM ? '▾' : '▸'}</span>
                            <span>{mun.nombre_municipio}</span>
                            <span className="rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-700">
                              MUNICIPIO
                            </span>
                            {mun.homonimo && (
                              <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                                Homónimo
                              </span>
                            )}
                            <span className="text-xs font-normal text-gray-500">
                              ({mun.parroquias.length} parroquia{mun.parroquias.length === 1 ? '' : 's'})
                            </span>
                          </button>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              className={estiloBotonSecundario}
                              onClick={() =>
                                abrirModal({
                                  tipo: 'crear',
                                  nivel: 'parroquia',
                                  nombre_estado: est.nombre_estado,
                                  nombre_municipio: mun.nombre_municipio,
                                  nombre_parroquia: '',
                                })
                              }
                            >
                              + Parroquia
                            </button>
                            <button
                              type="button"
                              className={estiloBotonSecundario}
                              onClick={() =>
                                abrirModal({
                                  tipo: 'editar',
                                  nivel: 'municipio',
                                  nombre_estado: est.nombre_estado,
                                  nombre_municipio: mun.nombre_municipio,
                                  nuevo_nombre: mun.nombre_municipio,
                                })
                              }
                            >
                              Renombrar
                            </button>
                            <button
                              type="button"
                              className={estiloBotonPeligro}
                              onClick={() =>
                                abrirModal({
                                  tipo: 'eliminar',
                                  nivel: 'municipio',
                                  nombre_estado: est.nombre_estado,
                                  nombre_municipio: mun.nombre_municipio,
                                  etiqueta: `el municipio "${mun.nombre_municipio}" (${est.nombre_estado})`,
                                })
                              }
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>

                        {abiertoM && (
                          <div className="mt-2 ml-6 space-y-1.5 border-l border-gray-200 pl-3">
                            {mun.parroquias.map((par) => (
                              <div
                                key={`${claveM}|${par.nombre_parroquia}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded bg-white px-2.5 py-1.5 text-sm border border-gray-100"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-gray-800">{par.nombre_parroquia}</span>
                                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">
                                    PARROQUIA
                                  </span>
                                  {par.homonimo && (
                                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                                      Homónimo
                                    </span>
                                  )}
                                  <span className="text-xs text-gray-500">
                                    {par.num_hitos} hito{par.num_hitos === 1 ? '' : 's'}
                                  </span>
                                </div>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    className={estiloBotonSecundario}
                                    onClick={() =>
                                      abrirModal({
                                        tipo: 'editar',
                                        nivel: 'parroquia',
                                        nombre_estado: est.nombre_estado,
                                        nombre_municipio: mun.nombre_municipio,
                                        nombre_parroquia: par.nombre_parroquia,
                                        nuevo_nombre: par.nombre_parroquia,
                                      })
                                    }
                                  >
                                    Renombrar
                                  </button>
                                  <button
                                    type="button"
                                    className={estiloBotonPeligro}
                                    onClick={() =>
                                      abrirModal({
                                        tipo: 'eliminar',
                                        nivel: 'parroquia',
                                        nombre_estado: est.nombre_estado,
                                        nombre_municipio: mun.nombre_municipio,
                                        nombre_parroquia: par.nombre_parroquia,
                                        etiqueta: `la parroquia "${par.nombre_parroquia}" (${mun.nombre_municipio}, ${est.nombre_estado})`,
                                      })
                                    }
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal?.tipo === 'crear' && (
        <Modal
          titulo={
            modal.nivel === 'estado'
              ? 'Nuevo estado'
              : modal.nivel === 'municipio'
                ? `Nuevo municipio en ${modal.nombre_estado}`
                : `Nueva parroquia en ${modal.nombre_municipio} (${modal.nombre_estado})`
          }
          onCerrar={() => setModal(null)}
          ancho="max-w-lg"
        >
          <form onSubmit={guardarCreacion} className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            {modal.nivel === 'estado' && (
              <>
                <Campo etiqueta="Nombre del estado *">
                  <input
                    required
                    className={estiloInput}
                    value={modal.nombre_estado}
                    onChange={(e) => setModal({ ...modal, nombre_estado: e.target.value })}
                    placeholder="Ej.: Miranda"
                  />
                </Campo>
                <Campo etiqueta="Primer municipio *" ayuda="Todo estado requiere al menos un municipio (R62).">
                  <input
                    required
                    className={estiloInput}
                    value={modal.nombre_municipio}
                    onChange={(e) => setModal({ ...modal, nombre_municipio: e.target.value })}
                    placeholder="Ej.: Brión"
                  />
                </Campo>
                <Campo etiqueta="Primera parroquia *" ayuda="Todo municipio requiere al menos una parroquia (R62).">
                  <input
                    required
                    className={estiloInput}
                    value={modal.nombre_parroquia}
                    onChange={(e) => setModal({ ...modal, nombre_parroquia: e.target.value })}
                    placeholder="Ej.: Higuerote"
                  />
                </Campo>
              </>
            )}

            {modal.nivel === 'municipio' && (
              <>
                <Campo etiqueta="Nombre del municipio *">
                  <input
                    required
                    className={estiloInput}
                    value={modal.nombre_municipio}
                    onChange={(e) => setModal({ ...modal, nombre_municipio: e.target.value })}
                    placeholder="Ej.: Chacao"
                  />
                </Campo>
                <Campo etiqueta="Primera parroquia *" ayuda="Todo municipio requiere al menos una parroquia (R62).">
                  <input
                    required
                    className={estiloInput}
                    value={modal.nombre_parroquia}
                    onChange={(e) => setModal({ ...modal, nombre_parroquia: e.target.value })}
                    placeholder="Ej.: Chacao"
                  />
                </Campo>
              </>
            )}

            {modal.nivel === 'parroquia' && (
              <Campo etiqueta="Nombre de la parroquia *">
                <input
                  required
                  className={estiloInput}
                  value={modal.nombre_parroquia}
                  onChange={(e) => setModal({ ...modal, nombre_parroquia: e.target.value })}
                  placeholder="Ej.: San Bernardino"
                />
              </Campo>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="submit" disabled={modal.enviando} className={estiloBoton}>
                {modal.enviando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal?.tipo === 'editar' && (
        <Modal titulo={`Renombrar ${modal.nivel}`} onCerrar={() => setModal(null)} ancho="max-w-md">
          <form onSubmit={guardarRenombre} className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <Campo etiqueta="Nuevo nombre *" ayuda="El cambio se propaga automáticamente a las entidades dependientes.">
              <input
                required
                className={estiloInput}
                value={modal.nuevo_nombre}
                onChange={(e) => setModal({ ...modal, nuevo_nombre: e.target.value })}
              />
            </Campo>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="submit" disabled={modal.enviando} className={estiloBoton}>
                {modal.enviando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal?.tipo === 'eliminar' && (
        <Modal titulo={`Eliminar ${modal.nivel}`} onCerrar={() => setModal(null)} ancho="max-w-md">
          <div className="space-y-4">
            <Aviso>{modal.error}</Aviso>
            <p className="text-sm text-gray-700">
              ¿Eliminar <strong>{modal.etiqueta}</strong>? No se podrá eliminar si tiene hitos o rutas asociadas, o si
              deja a su jurisdicción padre vacía (R62).
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="button" disabled={modal.enviando} className={estiloBotonPeligro} onClick={confirmarEliminacion}>
                {modal.enviando ? 'Eliminando…' : 'Eliminar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}