// Responsable: Andrés Castellanos — REQ-REP-01: estado de la infraestructura e incidencias
// Rol interesado: instituciones y entes públicos patrimoniales. Sirve para priorizar el presupuesto de
// mantenimiento, programar restauraciones y gestionar cierres o prórrogas según la severidad.
import Link from 'next/link';
import Aviso from '@/components/ui/Aviso';
import BotonImprimir from '@/components/ui/BotonImprimir';
import { estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { reporteInfraestructura } from '@/modulos/rutas/consultas';
import { leerSesion } from '@/lib/sesion';
import { conParametros } from '@/lib/cliente';

const TAMANO = 15;
const COLOR = { crítico: 'bg-red-100 text-red-800', medio: 'bg-amber-100 text-amber-800', bajo: 'bg-green-100 text-green-800' };
const fecha = (v) => (v ? new Date(v).toLocaleDateString('es-VE') : '—');

export default async function ReporteInfraestructura({ searchParams }) {
  const sesion = await leerSesion();
  if (!sesion) return <Aviso>Debe iniciar sesión para ver este reporte.</Aviso>;
  if (!['institucion', 'administrador'].includes(sesion.rol)) {
    return <Aviso tipo="info">Solo las instituciones y el administrador pueden ver el reporte de estado de la infraestructura e incidencias.</Aviso>;
  }
  const sp = await searchParams;
  const params = { ...sp, tamano: TAMANO };
  const { filas, total } = await reporteInfraestructura(params);
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const paginas = Math.max(1, Math.ceil(total / TAMANO));
  const filtros = { estado: sp.estado, municipio: sp.municipio, parroquia: sp.parroquia, severidad: sp.severidad, tipo: sp.tipo, buscar: sp.buscar };
  const enlace = (p) => conParametros('/reportes/infraestructura', { ...filtros, pagina: p });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-600">Hitos y tramos de vía con incidencias activas, hitos en restauración y tramos con cierre total por mantenimiento (REQ-REP-01). Emitido el {new Date().toLocaleDateString('es-VE')}.</p>
        </div>
        <BotonImprimir />
      </div>

      <form method="get" className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-sm">Estado<input name="estado" defaultValue={sp.estado ?? ''} className={`${estiloInput} mt-1 w-44`} /></label>
        <label className="text-sm">Municipio<input name="municipio" defaultValue={sp.municipio ?? ''} className={`${estiloInput} mt-1 w-44`} /></label>
        <label className="text-sm">Parroquia<input name="parroquia" defaultValue={sp.parroquia ?? ''} className={`${estiloInput} mt-1 w-44`} /></label>
        <label className="text-sm">Severidad
          <select name="severidad" defaultValue={sp.severidad ?? ''} className={`${estiloInput} mt-1 w-32`}>
            <option value="">Todas</option><option>crítico</option><option>medio</option><option>bajo</option>
          </select>
        </label>
        <label className="text-sm">Elemento
          <select name="tipo" defaultValue={sp.tipo ?? ''} className={`${estiloInput} mt-1 w-32`}>
            <option value="">Hitos y tramos</option><option value="hito">Hitos</option><option value="tramo">Tramos</option>
          </select>
        </label>
        <button className={estiloBotonSecundario}>Filtrar</button>
      </form>
      <p className="text-xs text-gray-500">El filtro por estado, municipio y parroquia aplica a los hitos; los tramos de vía no tienen delimitación territorial y siempre se muestran.</p>

      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>{['Elemento', 'Ubicación', 'Estado', 'Severidad', 'Reporte', 'Detección', 'Fecha estimada vigente', 'Prórrogas', 'Reportante', 'Rutas afectadas']
              .map((t) => <th key={t} className="whitespace-nowrap px-3 py-2 font-medium">{t}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filas.map((f, i) => (
              <tr key={i}>
                <td className="px-3 py-2"><span className="mr-1 rounded bg-gray-100 px-1.5 text-xs text-gray-700">{f.tipo_elemento}</span>{f.elemento}</td>
                <td className="px-3 py-2">{f.tipo_elemento === 'hito' ? `${f.nombre_parroquia}, ${f.nombre_municipio}, ${f.nombre_estado}` : '—'}</td>
                <td className="px-3 py-2">{f.estado_elemento}</td>
                <td className="px-3 py-2">{f.severidad ? <span className={`rounded px-2 py-0.5 text-xs font-medium ${COLOR[f.severidad]}`}>{f.severidad}</span> : '—'}</td>
                <td className="px-3 py-2">{f.num_reporte ?? '—'}</td>
                <td className="px-3 py-2">{fecha(f.fecha_deteccion)}</td>
                <td className="px-3 py-2">{fecha(f.fecha_estimada_vigente)}</td>
                <td className="px-3 py-2">{f.num_reporte ? f.cantidad_prorrogas : '—'}</td>
                <td className="px-3 py-2">{f.reportante ?? '—'}</td>
                <td className="px-3 py-2">{f.rutas_afectadas}</td>
              </tr>
            ))}
            {filas.length === 0 && <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-500">No hay elementos con problemas para esos filtros</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-700 print:hidden">
        <span>{total} elemento(s) · página {pagina} de {paginas}</span>
        <div className="flex gap-2">
          {pagina > 1 && <Link href={enlace(pagina - 1)} className="rounded border border-gray-300 px-3 py-1">Anterior</Link>}
          {pagina < paginas && <Link href={enlace(pagina + 1)} className="rounded border border-gray-300 px-3 py-1">Siguiente</Link>}
        </div>
      </div>
    </div>
  );
}
