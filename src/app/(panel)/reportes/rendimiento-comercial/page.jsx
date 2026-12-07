// Responsable: Andrés Castellanos — REQ-REP-03: rendimiento comercial, conversión de promociones y liquidación de credenciales
// Rol interesado: comercios y aliados de servicio. Sirve para medir el retorno de sus paquetes promocionales,
// controlar los cupos y conciliar los ingresos por credenciales de sus servicios y experiencias.
import Link from 'next/link';
import Aviso from '@/components/ui/Aviso';
import BotonImprimir from '@/components/ui/BotonImprimir';
import { estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { reporteRendimientoComercial } from '@/modulos/rutas/consultas';
import { rifComercio } from '@/modulos/rutas/permisos';
import { leerSesion } from '@/lib/sesion';
import { conParametros } from '@/lib/cliente';

const TAMANO = 15;
const bs = (v) => `Bs. ${Number(v).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fecha = (v) => (v ? new Date(v).toLocaleDateString('es-VE') : '—');

export default async function ReporteRendimientoComercial({ searchParams }) {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para ver este reporte.</Aviso>;
  if (!['comercio', 'institucion', 'administrador'].includes(sesion.rol)) {
    return <Aviso tipo="info">Solo los comercios, las instituciones y el administrador pueden ver el reporte de rendimiento comercial.</Aviso>;
  }

  const sp = await searchParams;
  const esComercio = sesion.rol === 'comercio';
  const comercio = esComercio ? await rifComercio(sesion) : null;
  const rifEfectivo = esComercio ? comercio.rif : sp.rif;
  const { filas, total, totales } = await reporteRendimientoComercial({ ...sp, rif: rifEfectivo, tamano: TAMANO });
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const paginas = Math.max(1, Math.ceil(total / TAMANO));
  const filtros = { rif: esComercio ? undefined : sp.rif, tipo: sp.tipo, buscar: sp.buscar };
  const enlace = (p) => conParametros('/reportes/rendimiento-comercial', { ...filtros, pagina: p });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-600">
            Credenciales emitidas, canjeadas, canceladas y vencidas por experiencia promovida y por servicio reservado (REQ-REP-03). Emitido el {new Date().toLocaleDateString('es-VE')}.
          </p>
          {comercio && (
            <p className="mt-1 text-xs font-medium text-gray-700">
              Comercio de la sesión: {comercio.razon_social} ({comercio.rif})
            </p>
          )}
        </div>
        <BotonImprimir />
      </div>

      <form method="get" className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-sm">Buscar<input name="buscar" defaultValue={sp.buscar ?? ''} placeholder={esComercio ? 'concepto' : 'razón social, RIF o concepto'} className={`${estiloInput} mt-1 w-64`} /></label>
        {!esComercio && <label className="text-sm">RIF<input name="rif" defaultValue={sp.rif ?? ''} className={`${estiloInput} mt-1 w-40`} /></label>}
        <label className="text-sm">Concepto
          <select name="tipo" defaultValue={sp.tipo ?? ''} className={`${estiloInput} mt-1 w-44`}>
            <option value="">Experiencias y servicios</option><option value="experiencia">Experiencias</option><option value="servicio">Servicios</option>
          </select>
        </label>
        <button className={estiloBotonSecundario}>Filtrar</button>
      </form>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        {[['Emitidas', totales.emitidas], ['Canjeadas', totales.canjeadas], ['Canceladas', totales.canceladas], ['Vencidas', totales.vencidas],
          ['Beneficiarios atendidos', totales.beneficiarios], ['Monto recaudado', bs(totales.monto)]].map(([t, v]) => (
          <div key={t} className="rounded border border-gray-200 p-3"><dt className="text-xs uppercase tracking-wide text-gray-500">{t}</dt><dd className="text-lg font-semibold">{v}</dd></div>
        ))}
      </dl>

      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>{['Comercio', 'Concepto', 'Vigencia', 'Descuento', 'Emitidas', 'Canjeadas', 'Canceladas', 'Vencidas', 'Beneficiarios', 'Monto recaudado']
              .map((t) => <th key={t} className="whitespace-nowrap px-3 py-2 font-medium">{t}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filas.map((f, i) => (
              <tr key={i}>
                <td className="px-3 py-2">{f.razon_social}<span className="block text-xs text-gray-500">{f.rif}</span></td>
                <td className="px-3 py-2"><span className="mr-1 rounded bg-gray-100 px-1.5 text-xs text-gray-700">{f.tipo}</span>{f.concepto}</td>
                <td className="px-3 py-2">{f.tipo === 'experiencia' ? `${fecha(f.fecha_activacion)} – ${fecha(f.fecha_vencimiento)}` : '—'}</td>
                <td className="px-3 py-2">{f.tipo === 'experiencia' ? `${Number(f.porcentaje_descuento)} %` : '—'}</td>
                <td className="px-3 py-2">{f.credenciales_emitidas}</td><td className="px-3 py-2">{f.canjeadas}</td>
                <td className="px-3 py-2">{f.canceladas}</td><td className="px-3 py-2">{f.vencidas}</td>
                <td className="px-3 py-2">{f.beneficiarios_atendidos}</td><td className="px-3 py-2">{bs(f.monto_recaudado)}</td>
              </tr>
            ))}
            {filas.length === 0 && <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-500">No hay credenciales para esos filtros</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500">Beneficiarios atendidos: suma de las credenciales canjeadas. Monto recaudado: suma de las credenciales no canceladas. Los totales corresponden a todo el filtro, no solo a esta página.</p>

      <div className="flex items-center justify-between text-sm text-gray-700 print:hidden">
        <span>{total} fila(s) · página {pagina} de {paginas}</span>
        <div className="flex gap-2">
          {pagina > 1 && <Link href={enlace(pagina - 1)} className="rounded border border-gray-300 px-3 py-1">Anterior</Link>}
          {pagina < paginas && <Link href={enlace(pagina + 1)} className="rounded border border-gray-300 px-3 py-1">Siguiente</Link>}
        </div>
      </div>
    </div>
  );
}
