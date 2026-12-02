/** Datos de apoyo de V-02 y V-03 (servicios en ruta, transbordo, evaluaciones). Ruta mostrada: Bolivariana. */
/** Distancia y tiempo calculados desde el inicio de la ruta; "hoy" es miércoles 04/11/2026. */
export const serviciosEnRuta = [
    { comercioId: 'c-cafe', distanciaM: 640, minutos: 9, horarioHoy: '07:00–19:00' },
    { comercioId: 'c-sanitarios', distanciaM: 1150, minutos: 16, horarioHoy: '06:00–20:00' },
    { comercioId: 'c-bici', distanciaM: 2380, minutos: 34, horarioHoy: '08:00–17:00' },
];
export const paradasTransbordo = [
    { codigo: 'MCA-L1-08', equipamiento: ['Techo', 'Iluminación nocturna', 'Taquilla', 'Vigilancia'], viaAdyacente: { texto: 'AV-BARALT · Tramo 3', estado: 'Operativa' }, enRuta: true },
    { codigo: 'MCA-L1-09', equipamiento: ['Techo', 'Iluminación nocturna', 'Taquilla', 'Bicicletas'], viaAdyacente: { texto: 'AV-URDANETA · Tramo 2', estado: 'Operativa' }, enRuta: false },
    { codigo: 'BUS-LIB-112', equipamiento: [], viaAdyacente: { texto: 'AV-URDANETA · Tramo 3', estado: 'Cierre total' }, enRuta: false },
];
/** Distribución de calificaciones de la Ruta Bolivariana (1★ a 5★); promedio 4,6. */
export const distribucionRuta = { 5: 31, 4: 9, 3: 2, 2: 1, 1: 0 };
/** Reseñas del hito Quinta de Anauco (V-03). */
export const resumenHitoAnauco = { calificacion: 4.6, seguridad: 4.2, total: 12 };
export const resenasHitoAnauco = [
    { id: 'RES-000290', visitanteId: 'v-sm', fecha: '2026-10-08', calificacion: 5, seguridad: 4, opinion: 'Un jardín precioso y una casona muy bien cuidada. Las guías explican con paciencia cada sala.' },
    { id: 'RES-000301', visitanteId: 'v-do', fecha: '2026-10-14', calificacion: 4, seguridad: 4, opinion: 'Vale la pena la visita. Conviene ir temprano porque el concierto de los sábados llena el patio.' },
];
export const descripcionesEvento = {
    'ev-5': 'Taller de pintura con técnicas del siglo XVIII para niños de 6 a 12 años, en el jardín de la quinta.',
    'ev-1': 'Cuarteto de cuerdas con repertorio caraqueño de los siglos XVIII y XIX en el patio central.',
};
