'use client';

import clsx from 'clsx';
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, Eye, Pencil, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { Enlace } from '@/components/ui/Enlace';
import { numero } from '@/lib/formato';
import { Selector } from '@/components/ui/formulario/Selector';
import { Boton } from '@/components/ui/Boton';

/**
 * Tabla de datos solo visual: recibe por props qué mostrar abierto u ordenado. Búsqueda, filtros,
 * orden y paginación se dibujan en el estado que pide la captura.
 */
export function TablaDatos({ columnas, filas, idFila, total, desde = 1, porPagina = 10, pagina = 1, orden, busqueda = '', placeholderBusqueda = 'Buscar…', avanzada, acciones = { ver: true, editar: undefined, eliminar: true }, accionesCabecera, claseFila, }) {
    const hasta = desde + filas.length - 1;
    const paginas = Math.max(1, Math.ceil(total / porPagina));
    const verPaginas = paginas <= 5 ? Array.from({ length: paginas }, (_, i) => i + 1) : [1, 2, 3, '…', paginas];
    return (<div className="overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-tarjeta">
      {/* Barra de herramientas */}
      <div className="flex items-center gap-3 border-b border-borde px-4 py-3">
        <div className="relative w-80">
          <Search size={16} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave"/>
          <input type="search" aria-label="Buscar" defaultValue={busqueda} placeholder={placeholderBusqueda} className="h-9 w-full rounded-suave border border-borde-fuerte bg-superficie pl-9 pr-3 text-cuerpo transition-colors placeholder:text-texto-suave/70 hover:border-texto-suave focus:border-secundario-600 focus:outline-none focus:ring-2 focus:ring-secundario-600/25"/>
        </div>
        {avanzada && (<Boton variante="secundario" tamano="sm" icono={SlidersHorizontal} aria-expanded={avanzada.abierta} className={clsx('h-9', avanzada.abierta && 'border-primario bg-primario-50 text-primario-800')}>
            Búsqueda avanzada
            <ChevronDown size={14} strokeWidth={1.75} aria-hidden className={clsx('transition-transform', avanzada.abierta && 'rotate-180')}/>
          </Boton>)}
        {avanzada?.aplicados?.map((a) => (<span key={a} className="inline-flex h-7 items-center gap-1 rounded-full bg-primario-50 pl-2.5 pr-1.5 text-ayuda font-medium text-primario-800">
            {a}
            <X size={12} strokeWidth={2} aria-label={`Quitar filtro ${a}`}/>
          </span>))}
        <div className="ml-auto flex items-center gap-2">{accionesCabecera}</div>
      </div>

      {/* Filtros por columna */}
      {avanzada?.abierta && (<div className="border-b border-borde bg-fondo px-4 py-4">
          <div className="grid grid-cols-4 gap-x-4 gap-y-3">
            {avanzada.filtros.map((f) => (<label key={f.etiqueta} className="block text-ayuda font-medium text-texto-suave">
                {f.etiqueta}
                <div className="mt-1 text-cuerpo font-normal">
                  {f.opciones ? (<Selector className="h-9" marcador="Todos" defaultValue={f.valor ?? ''} opciones={f.opciones}/>) : (<input defaultValue={f.valor} placeholder={f.placeholder} className="h-9 w-full rounded-suave border border-borde-fuerte bg-superficie px-3 text-cuerpo focus:border-secundario-600 focus:outline-none focus:ring-2 focus:ring-secundario-600/25"/>)}
                </div>
              </label>))}
          </div>
          <div className="mt-4 flex gap-2">
            <Boton tamano="sm">Aplicar filtros</Boton>
            <Boton tamano="sm" variante="fantasma">Limpiar</Boton>
          </div>
        </div>)}

      {/* Tabla */}
      <table className="w-full border-collapse text-cuerpo">
        <thead>
          <tr className="border-b border-borde bg-fondo">
            {columnas.map((c) => {
            const activa = orden?.clave === c.clave;
            return (<th key={c.clave} scope="col" style={c.ancho ? { width: c.ancho } : undefined} aria-sort={activa ? (orden.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={clsx('px-4 py-2.5 text-ayuda font-semibold', c.alinear === 'der' ? 'text-right' : 'text-left', activa ? 'text-texto' : 'text-texto-suave')}>
                  <span className={clsx('inline-flex items-center gap-1', c.alinear === 'der' && 'flex-row-reverse')}>
                    {c.etiqueta}
                    {activa ? (orden.dir === 'asc' ? <ArrowUp size={13} strokeWidth={2} className="text-primario"/> : <ArrowDown size={13} strokeWidth={2} className="text-primario"/>) : (<ChevronsUpDown size={13} strokeWidth={1.75} className="opacity-40"/>)}
                  </span>
                </th>);
        })}
            {acciones && <th scope="col" className="px-4 py-2.5 text-right text-ayuda font-semibold text-texto-suave">Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (<tr key={idFila(fila)} className={clsx('border-b border-borde last:border-b-0 transition-colors hover:bg-primario-50/50', claseFila?.(fila))}>
              {columnas.map((c) => (<td key={c.clave} className={clsx('px-4 py-2.5 align-middle', c.alinear === 'der' && 'text-right tabular-nums', c.mono && 'font-mono text-ayuda tracking-tight')}>
                  {c.celda ? c.celda(fila) : String(fila[c.clave] ?? '—')}
                </td>))}
              {acciones && (<td className="px-4 py-2.5">
                  <div className="flex justify-end gap-0.5">
                    {acciones.ver !== false && <BotonFila etiqueta="Ver" icono={Eye}/>}
                    {acciones.editar && (<Enlace href={acciones.editar(fila)} aria-label="Editar" title="Editar" className="grid size-8 place-items-center rounded-suave text-texto-suave transition-colors hover:bg-primario-50 hover:text-primario-800">
                        <Pencil size={16} strokeWidth={1.75}/>
                      </Enlace>)}
                    {acciones.eliminar !== false && <BotonFila etiqueta="Eliminar" icono={Trash2} peligro/>}
                  </div>
                </td>)}
            </tr>))}
        </tbody>
      </table>

      {/* Pie: contador y paginación */}
      <div className="flex items-center justify-between border-t border-borde bg-fondo px-4 py-2.5 text-cuerpo text-texto-suave">
        <p>
          Mostrando <span className="tabular-nums text-texto">{numero(desde)}–{numero(hasta)}</span> de <span className="tabular-nums text-texto">{numero(total)}</span>
        </p>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-ayuda">
            Filas por página
            <Selector className="h-8 w-20 text-cuerpo" defaultValue={String(porPagina)} opciones={['10', '25', '50']} aria-label="Filas por página"/>
          </label>
          <nav aria-label="Paginación" className="flex items-center gap-1">
            <BotonPagina aria-label="Página anterior" deshabilitado={pagina === 1}><ChevronLeft size={16} strokeWidth={1.75}/></BotonPagina>
            {verPaginas.map((p, i) => (<BotonPagina key={`${p}-${i}`} actual={p === pagina} deshabilitado={p === '…'}>{typeof p === 'number' ? numero(p) : p}</BotonPagina>))}
            <BotonPagina aria-label="Página siguiente" deshabilitado={pagina === paginas}><ChevronRight size={16} strokeWidth={1.75}/></BotonPagina>
          </nav>
        </div>
      </div>
    </div>);
}
function BotonFila({ etiqueta, icono: Icono, peligro }) {
    return (<button type="button" aria-label={etiqueta} title={etiqueta} className={clsx('grid size-8 place-items-center rounded-suave text-texto-suave transition-colors', peligro ? 'hover:bg-rojo-fondo hover:text-rojo-texto' : 'hover:bg-primario-50 hover:text-primario-800')}>
      <Icono size={16} strokeWidth={1.75}/>
    </button>);
}
function BotonPagina({ children, actual, deshabilitado, ...resto }) {
    return (<button type="button" disabled={deshabilitado} aria-current={actual ? 'page' : undefined} className={clsx('grid h-8 min-w-8 place-items-center rounded-suave px-2 text-cuerpo tabular-nums transition-colors', actual ? 'bg-primario font-medium text-white' : 'text-texto hover:bg-superficie', deshabilitado && !actual && 'text-texto-suave/50 hover:bg-transparent')} {...resto}>
      {children}
    </button>);
}
