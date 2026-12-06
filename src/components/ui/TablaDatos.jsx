'use client';
// Autor: Andrés Castellanos (C.I. 30.990.283)
// Tabla con paginado, búsqueda y orden por columnas, hecho en el servidor con lib/listado.js.
//
// Uso:
//   <TablaDatos
//     url="/api/paradas"                              // responde { filas, total }
//     columnas={[{ clave: 'nombre', titulo: 'Nombre' },
//                { clave: 'tarifa', titulo: 'Tarifa', ordenable: false, render: (fila) => `Bs ${fila.tarifa}` }]}
//     acciones={(fila) => <button>Editar</button>}    // opcional: botones de cada fila
//     filtros={{ modalidad: 'metro' }}                // opcional: parámetros fijos o de filtros externos
//     version={n}                                     // al cambiar, recarga la tabla (tras crear/editar/eliminar)
//     claveFila={(fila) => fila.id}                   // opcional
//   />
import { useEffect, useState } from 'react';
import { conParametros } from '@/lib/cliente';

const TAMANOS = [5, 10, 25, 50];

export default function TablaDatos({
  url, columnas, acciones, filtros = {}, version = 0, claveFila,
  ordenInicial, dirInicial = 'asc', tamanoInicial = 10, placeholder = 'Buscar...',
}) {
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(tamanoInicial);
  const [escrito, setEscrito] = useState('');
  const [buscar, setBuscar] = useState('');
  const [orden, setOrden] = useState(ordenInicial);
  const [dir, setDir] = useState(dirInicial);
  const [estado, setEstado] = useState({ filas: [], total: 0, cargando: true, error: null });
  const claveFiltros = JSON.stringify(filtros);

  // La búsqueda espera 300 ms después de la última tecla
  useEffect(() => {
    const t = setTimeout(() => { setBuscar(escrito); setPagina(1); }, 300);
    return () => clearTimeout(t);
  }, [escrito]);

  // Si cambian los filtros externos se vuelve a la primera página
  const [filtrosPrevios, setFiltrosPrevios] = useState(claveFiltros);
  if (filtrosPrevios !== claveFiltros) {
    setFiltrosPrevios(claveFiltros);
    setPagina(1);
  }

  useEffect(() => {
    const control = new AbortController();
    const direccion = conParametros(url, { ...JSON.parse(claveFiltros), pagina, tamano, buscar, orden, dir });
    fetch(direccion, { signal: control.signal })
      .then(async (r) => {
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.error || 'No se pudieron cargar los datos');
        setEstado({ filas: datos.filas, total: datos.total, cargando: false, error: null });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setEstado((s) => ({ ...s, cargando: false, error: e.message }));
      });
    return () => control.abort();
  }, [url, pagina, tamano, buscar, orden, dir, claveFiltros, version]);

  const totalPaginas = Math.max(1, Math.ceil(estado.total / tamano));
  const ordenarPor = (clave) => {
    if (orden === clave) setDir(dir === 'asc' ? 'desc' : 'asc');
    else { setOrden(clave); setDir('asc'); }
    setPagina(1);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search" value={escrito} onChange={(e) => setEscrito(e.target.value)} placeholder={placeholder}
          aria-label="Buscar" className="w-64 rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900"
        />
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          Filas
          <select value={tamano} onChange={(e) => { setTamano(Number(e.target.value)); setPagina(1); }}
            className="rounded border border-gray-300 bg-white px-1 py-1 text-sm text-gray-900">
            {TAMANOS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <span className="text-sm text-gray-500">{estado.total} registro(s)</span>
      </div>

      {estado.error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{estado.error}</p>}

      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              {columnas.map((c) => {
                const ordenable = c.ordenable !== false;
                const activa = orden === c.clave;
                return (
                  <th key={c.clave} scope="col" className="whitespace-nowrap px-3 py-2 font-medium"
                    aria-sort={activa ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {ordenable ? (
                      <button type="button" onClick={() => ordenarPor(c.clave)} className="inline-flex items-center gap-1 hover:text-blue-700">
                        {c.titulo}<span aria-hidden="true" className="text-xs">{activa ? (dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    ) : c.titulo}
                  </th>
                );
              })}
              {acciones && <th scope="col" className="px-3 py-2 font-medium">Acciones</th>}
            </tr>
          </thead>
          <tbody className={`divide-y divide-gray-100 text-gray-900 ${estado.cargando ? 'opacity-50' : ''}`}>
            {estado.filas.map((fila, i) => (
              <tr key={claveFila ? claveFila(fila) : i} className="hover:bg-gray-50">
                {columnas.map((c) => (
                  <td key={c.clave} className="px-3 py-2">{c.render ? c.render(fila) : (fila[c.clave] ?? '—')}</td>
                ))}
                {acciones && <td className="whitespace-nowrap px-3 py-2">{acciones(fila)}</td>}
              </tr>
            ))}
            {!estado.cargando && estado.filas.length === 0 && (
              <tr><td colSpan={columnas.length + (acciones ? 1 : 0)} className="px-3 py-6 text-center text-gray-500">Sin resultados</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-700">
        <span>Página {pagina} de {totalPaginas}</span>
        <div className="flex gap-2">
          <button type="button" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}
            className="rounded border border-gray-300 bg-white px-3 py-1 disabled:opacity-40">Anterior</button>
          <button type="button" disabled={pagina >= totalPaginas} onClick={() => setPagina(pagina + 1)}
            className="rounded border border-gray-300 bg-white px-3 py-1 disabled:opacity-40">Siguiente</button>
        </div>
      </div>
    </div>
  );
}
