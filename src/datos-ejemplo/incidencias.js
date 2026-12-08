/** Fecha de referencia de los datos de ejemplo. */
export const HOY = '2026-11-04';
/** El reporte que se crea en V-09 recibe este número. */
export const NUMERO_NUEVA_INCIDENCIA = '000148';
export const incidencias = [
    {
        numero: '000142',
        afecta: { tipo: 'tramo', tramoId: 'AV-URDANETA-T3' },
        reportadaPor: { tipo: 'institucion', institucionId: 'i-fchc' },
        deteccion: '2026-10-28T07:30',
        fechaEstimada: '2026-11-20',
        prorrogas: [],
        severidad: 'Crítico',
        estado: 'Activa',
        cierreTotal: true,
        narrativa: 'Colapso parcial de alcantarilla; cierre total del tramo para repavimentación.',
    },
    {
        numero: '000139',
        afecta: { tipo: 'hito', hitoId: 'casa-natal-libertador' },
        reportadaPor: { tipo: 'guia', guiaId: 'g-jgp' },
        deteccion: '2026-10-15T11:00',
        fechaEstimada: '2026-10-30', // superada: "Requiere prórroga o cierre"
        prorrogas: [],
        severidad: 'Medio',
        estado: 'Activa',
        narrativa: 'Filtración en el techo del corredor norte.',
    },
    {
        numero: '000136',
        afecta: { tipo: 'tramo', tramoId: 'AV-BARALT-T4' },
        reportadaPor: { tipo: 'institucion', institucionId: 'i-ipc' },
        deteccion: '2026-10-10T19:00',
        fechaEstimada: '2026-10-31',
        prorrogas: [{ fecha: '2026-11-18', justificacion: 'Retraso en la entrega del material de pavimentación.' }],
        severidad: 'Bajo',
        estado: 'Activa',
        narrativa: 'Hundimiento localizado del pavimento en el canal de la derecha.',
    },
    {
        numero: '000145',
        afecta: { tipo: 'hito', hitoId: 'panteon-nacional' },
        reportadaPor: { tipo: 'visitante', visitanteId: 'v-mfr' },
        deteccion: '2026-11-03T16:20',
        fechaEstimada: '2026-11-10',
        prorrogas: [],
        severidad: 'Crítico',
        severidadEsPropuesta: true,
        estado: 'Preliminar',
        narrativa: 'Desprendimiento de un fragmento de cornisa en la fachada principal; riesgo para los visitantes en el acceso.',
        avisoConfirmacion: { visitantes: 14, tramosAlternosIds: ['BLV-PANTEON-T1', 'CALLE-GRADILLAS-T1'] },
    },
    {
        numero: '000147',
        afecta: { tipo: 'hito', hitoId: 'quinta-anauco' },
        reportadaPor: { tipo: 'visitante', visitanteId: 'v-ls' },
        deteccion: '2026-11-04T09:40',
        fechaEstimada: '2026-11-15',
        prorrogas: [],
        severidad: 'Bajo',
        severidadEsPropuesta: true,
        estado: 'Preliminar',
        narrativa: 'Desprendimiento de pintura en un muro del corredor de acceso al jardín.',
    },
    {
        numero: '000131',
        afecta: { tipo: 'tramo', tramoId: 'SEND-SABAS-NIEVES-T2' },
        reportadaPor: { tipo: 'institucion', institucionId: 'i-inparques' },
        deteccion: '2026-09-12T06:45',
        fechaEstimada: '2026-09-22',
        prorrogas: [{ fecha: '2026-09-30', justificacion: 'Lluvias persistentes retrasaron el despeje del sendero.' }],
        severidad: 'Medio',
        estado: 'Resuelta',
        resueltaEn: '2026-09-28',
        narrativa: 'Deslizamiento de material sobre el sendero tras lluvias intensas.',
    },
];
export const incidenciaPorNumero = (numero) => {
    const i = incidencias.find((x) => x.numero === numero);
    if (!i)
        throw new Error(`Incidencia desconocida: ${numero}`);
    return i;
};
/** Fecha estimada vigente: la de la última prórroga, o la original. */
export const fechaVigente = (i) => i.prorrogas.at(-1)?.fecha ?? i.fechaEstimada;
/** Una incidencia activa cuya fecha vigente ya pasó requiere prórroga o cierre. */
export const requiereProrroga = (i) => i.estado === 'Activa' && fechaVigente(i) < HOY;
