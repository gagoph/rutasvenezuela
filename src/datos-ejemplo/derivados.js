import { hitoPorId } from '@/datos-ejemplo/hitos';
import { incidencias } from '@/datos-ejemplo/incidencias';
import { paradaPorCodigo } from '@/datos-ejemplo/paradas';
import { comercios, guias, instituciones, nombreCompleto, visitantes } from '@/datos-ejemplo/actores';
import { nodoPorId, textoTramo, tramoPorId } from '@/datos-ejemplo/vias';

export const ORDEN_DIAS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
export const NOMBRE_DIA = { Lu: 'Lunes', Ma: 'Martes', Mi: 'Miércoles', Ju: 'Jueves', Vi: 'Viernes', Sá: 'Sábado', Do: 'Domingo' };
/** Horario del hito día por día; null = cerrado ese día. Un hito de libre acceso no tiene horario. */
export function horarioPorDia(hito) {
    if (hito.acceso.tipo === 'libre')
        return null;
    const { bloques } = hito.acceso;
    return ORDEN_DIAS.map((dia) => ({
        dia,
        franjas: bloques.filter((b) => b.dias.includes(dia)).map((b) => `${b.desde}–${b.hasta}`),
    }));
}
export function resolverPaso(p) {
    if (p.tipo === 'hito') {
        const hito = hitoPorId(p.hitoId);
        return { orden: p.orden, tipo: 'hito', nombre: hito.nombre, detalle: hito.estado, hito };
    }
    const parada = paradaPorCodigo(p.paradaCodigo);
    return { orden: p.orden, tipo: 'parada', nombre: parada.nombre, detalle: `${parada.codigo} · ${parada.modalidad}`, parada };
}
/** Coordenada aproximada de una parada: punto del tramo a su distancia desde el inicio. */
export function coordenadaParada(parada) {
    if (!parada.tramoId || parada.distanciaM === null)
        return null;
    const tramo = tramoPorId(parada.tramoId);
    const a = nodoPorId(tramo.nodoInicialId);
    const b = nodoPorId(tramo.nodoFinalId);
    const f = Math.min(1, parada.distanciaM / tramo.longitudM);
    return { latitud: a.latitud + (b.latitud - a.latitud) * f, longitud: a.longitud + (b.longitud - a.longitud) * f };
}
export function coordenadaPaso(p) {
    return p.tipo === 'hito' ? hitoPorId(p.hitoId).ubicacion : coordenadaParada(paradaPorCodigo(p.paradaCodigo));
}
export const hitoIdsDeRuta = (ruta) => ruta.itinerario.flatMap((p) => (p.tipo === 'hito' ? [p.hitoId] : []));
/** Incidencias activas que afectan un hito de la ruta o un tramo de acceso a esos hitos (REQ-FVA-03). */
export function incidenciasActivasDeRuta(ruta) {
    const hitos = hitoIdsDeRuta(ruta);
    const tramosAcceso = new Set(hitos.flatMap((id) => hitoPorId(id).accesosVia.map((a) => a.tramoId)));
    return incidencias.filter((i) => i.estado === 'Activa' &&
        (i.afecta.tipo === 'hito' ? hitos.includes(i.afecta.hitoId) : tramosAcceso.has(i.afecta.tramoId)));
}
/** Rutas afectadas por una incidencia: las que tienen el hito como paso, o una parada o un hito con acceso en el tramo. */
export function rutasAfectadas(i, rutas) {
    return rutas.filter((r) => r.itinerario.some((p) => {
        if (i.afecta.tipo === 'hito')
            return p.tipo === 'hito' && p.hitoId === i.afecta.hitoId;
        const tramo = i.afecta.tramoId;
        return p.tipo === 'parada' ? paradaPorCodigo(p.paradaCodigo).tramoId === tramo : hitoPorId(p.hitoId).accesosVia.some((a) => a.tramoId === tramo);
    }));
}
/** "Casa Natal del Libertador" o "AV-URDANETA · Tramo 3". */
export const afectaTexto = (i) => (i.afecta.tipo === 'hito' ? hitoPorId(i.afecta.hitoId).nombre : textoTramo(i.afecta.tramoId));
/** Quién reportó la incidencia, con su identificador. */
export function reportanteTexto(i) {
    const r = i.reportadaPor;
    if (r.tipo === 'visitante') {
        const v = visitantes.find((x) => x.id === r.visitanteId);
        return { tipo: 'Visitante', nombre: nombreCompleto(v), id: `${v.documento.tipo === 'Cédula' ? 'C.I.' : 'Pas.'} ${v.documento.numero}` };
    }
    if (r.tipo === 'guia') {
        const g = guias.find((x) => x.id === r.guiaId);
        return { tipo: 'Guía', nombre: nombreCompleto(g), id: `RTN ${g.rtn}` };
    }
    const n = instituciones.find((x) => x.id === r.institucionId);
    return { tipo: 'Institución', nombre: n.denominacion, id: n.rif };
}
export const comercioPorId = (id) => comercios.find((c) => c.id === id);
