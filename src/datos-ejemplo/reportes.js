/**
 * Cifras compartidas de los reportes. Aquí solo van las que ya fijan los datos de ejemplo;
 * los pasos 05 y 06 agregan las series y tablas de cada reporte.
 */
export const reportes = {
    /** Panteón Nacional: seguridad percibida promedio, últimos 90 días (banner de V-02). */
    seguridadPanteon90d: 2.3,
    /** Índice promedio de seguridad de la Ruta Bolivariana. */
    seguridadRutaBolivariana: 3.9,
    /** Visitantes con credenciales programadas en el período al confirmar la incidencia 000145. */
    visitantesAvisoIncidencia000145: 14,
};
/* ───────── I-11 Afluencia, calidad y seguridad percibida (jun–nov 2026) ───────── */
export const afluenciaMensual = [
    { mes: 'Jun', recorridos: 48, visitas: 120 },
    { mes: 'Jul', recorridos: 57, visitas: 148 },
    { mes: 'Ago', recorridos: 63, visitas: 172 },
    { mes: 'Sep', recorridos: 71, visitas: 205 },
    { mes: 'Oct', recorridos: 82, visitas: 271 },
    { mes: 'Nov', recorridos: 91, visitas: 320 },
];
export const indicadoresAfluencia = {
    recorridos: 412,
    visitas: 1236,
    credencialesEmitidas: 689,
    calificacion: 4.5,
    seguridad: 4.0,
    accesibilidadFisicaPct: 12.4,
};
export const seguridadPorMunicipio = [
    { municipio: 'Libertador (Distrito Capital)', valor: 3.9 },
    { municipio: 'Libertador (Mérida)', valor: 4.2 },
    { municipio: 'Miranda (Falcón)', valor: 4.4 },
    { municipio: 'Brión (Miranda)', valor: 4.1 },
    { municipio: 'Arismendi (Sucre)', valor: 4.5 },
    { municipio: 'Angostura del Orinoco (Bolívar)', valor: 4.0 },
];
export const visitantesPorPais = [
    { pais: 'Venezuela', visitantes: 612 },
    { pais: 'Colombia', visitantes: 84 },
    { pais: 'Alemania', visitantes: 63 },
    { pais: 'Francia', visitantes: 51 },
    { pais: 'España', visitantes: 47 },
    { pais: 'Estados Unidos', visitantes: 38 },
];
export const filasAfluencia = [
    { clave: 'r-bolivariana', tipo: 'ruta', nombre: 'Ruta Bolivariana del Centro Histórico', estado: 'Distrito Capital', municipio: 'Libertador', cantidad: 168, credenciales: 326, calificacion: 4.6, seguridad: 3.9, accesibilidadPct: 14.3 },
    { clave: 'r-cacao-sucre', tipo: 'ruta', nombre: 'Ruta del Cacao', estado: 'Sucre', municipio: 'Arismendi', cantidad: 74, credenciales: 112, calificacion: 4.8, seguridad: 4.5, accesibilidadPct: 8.1 },
    { clave: 'r-cacao-miranda', tipo: 'ruta', nombre: 'Ruta del Cacao', estado: 'Miranda', municipio: 'Brión', cantidad: 59, credenciales: 71, calificacion: 4.3, seguridad: 4.1, accesibilidadPct: 10.2 },
    { clave: 'r-coro', tipo: 'ruta', nombre: 'Coro Colonial', estado: 'Falcón', municipio: 'Miranda', cantidad: 66, credenciales: 49, calificacion: 4.5, seguridad: 4.4, accesibilidadPct: 9.1 },
    { clave: 'plaza-bolivar-caracas', tipo: 'hito', nombre: 'Plaza Bolívar de Caracas', estado: 'Distrito Capital', municipio: 'Libertador', cantidad: 392, credenciales: 0, calificacion: 4.4, seguridad: 3.8, accesibilidadPct: 13.5 },
    { clave: 'panteon-nacional', tipo: 'hito', nombre: 'Panteón Nacional', estado: 'Distrito Capital', municipio: 'Libertador', cantidad: 310, credenciales: 94, calificacion: 4.1, seguridad: 2.3, accesibilidadPct: 15.8 },
    { clave: 'quinta-anauco', tipo: 'hito', nombre: 'Museo de Arte Colonial Quinta de Anauco', estado: 'Distrito Capital', municipio: 'Libertador', cantidad: 204, credenciales: 37, calificacion: 4.6, seguridad: 4.2, accesibilidadPct: 11.0 },
];
/* ───────── G-02 Desempeño del guía José Gregorio Pérez (noviembre 2026) ───────── */
export const indicadoresGuia = { experiencias: 2, grupos: 6, turistas: 31, credencialesValidadas: 18, ingreso: 270 };
export const idiomasDemandados = [
    { idioma: 'Español', turistas: 14 },
    { idioma: 'Inglés', turistas: 8 },
    { idioma: 'Alemán', turistas: 5 },
    { idioma: 'Francés', turistas: 3 },
    { idioma: 'Portugués', turistas: 1 },
];
export const filasGuia = [
    { experienciaId: 'exp-desayuno-bolivariana', grupos: 4, turistas: 22 },
    { experienciaId: 'exp-pedaleando', grupos: 2, turistas: 9 },
];
/* ───────── C-02 Rendimiento comercial de Café Casco Histórico (octubre–noviembre 2026) ───────── */
export const indicadoresComercio = { emitidas: 9, canjeadas: 24, canceladas: 5, vencidas: 3, beneficiarios: 58, monto: 1098.5 };
export const filasComercio = [
    { nombre: 'Desayuno criollo y Ruta Bolivariana', tipo: 'experiencia', experienciaId: 'exp-desayuno-bolivariana', emitidas: 5, canjeadas: 6, canceladas: 2, vencidas: 1, beneficiarios: 27, monto: 850.5 },
    { nombre: 'Desayuno criollo', tipo: 'servicio', emitidas: 4, canjeadas: 18, canceladas: 3, vencidas: 2, beneficiarios: 31, monto: 248 },
];
