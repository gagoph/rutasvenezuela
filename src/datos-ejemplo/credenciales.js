/** Credenciales de María Fernanda Rodríguez. El validador de las de hitos es un ejemplo: confirmar con el ERS. */
export const credenciales = [
    {
        codigo: 'RV-7KQ2-M9XA',
        visitanteId: 'v-mfr',
        reserva: { tipo: 'experiencia', experienciaId: 'exp-desayuno-bolivariana' },
        programada: '2026-11-07T08:00',
        beneficiarios: 2,
        monto: 63,
        validador: { tipo: 'guia', guiaId: 'g-jgp' },
        estado: 'Emitido',
    },
    {
        codigo: 'RV-4PL7-T2WN',
        visitanteId: 'v-mfr',
        reserva: { tipo: 'hito', hitoId: 'panteon-nacional' },
        programada: '2026-11-07T11:30',
        beneficiarios: 2,
        monto: 4,
        validador: { tipo: 'guia', guiaId: 'g-jgp' },
        estado: 'Emitido',
    },
    {
        codigo: 'RV-9WD4-K6TB',
        visitanteId: 'v-mfr',
        reserva: { tipo: 'servicio', servicioId: 's-bici' },
        programada: '2026-11-03T09:00',
        beneficiarios: 1,
        monto: 12,
        validador: { tipo: 'comercio', comercioId: 'c-bici' },
        estado: 'Canjeado',
        canjeadaEn: '2026-11-03T10:15',
    },
    {
        codigo: 'RV-5MN1-Q8RC',
        visitanteId: 'v-mfr',
        reserva: { tipo: 'hito', hitoId: 'quinta-anauco' },
        programada: '2026-10-20T10:00',
        beneficiarios: 1,
        monto: 3,
        validador: { tipo: 'guia', guiaId: 'g-as' },
        estado: 'Cancelado',
    },
    {
        codigo: 'RV-2JX6-H3VE',
        visitanteId: 'v-mfr',
        reserva: { tipo: 'experiencia', experienciaId: 'exp-pedaleando' },
        programada: '2026-10-25T09:00',
        beneficiarios: 1,
        monto: 28,
        validador: { tipo: 'guia', guiaId: 'g-jgp' },
        estado: 'Vencido',
    },
];
export const credencialPorCodigo = (codigo) => {
    const c = credenciales.find((x) => x.codigo === codigo);
    if (!c)
        throw new Error(`Credencial desconocida: ${codigo}`);
    return c;
};
