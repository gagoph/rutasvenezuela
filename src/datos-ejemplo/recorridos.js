export const recorridos = [
    // María Fernanda Rodríguez
    { id: 'rec-mfr-bolivariana', visitanteId: 'v-mfr', rutaId: 'r-bolivariana', inicio: '2026-11-02T08:10', fin: '2026-11-02T11:40' },
    { id: 'rec-mfr-coro', visitanteId: 'v-mfr', rutaId: 'r-coro', inicio: '2026-09-15T09:00', fin: '2026-09-15T11:45' },
    { id: 'rec-mfr-tarde', visitanteId: 'v-mfr', rutaId: 'r-mi-tarde', inicio: '2026-11-04T14:05' },
    // Recorridos de otros visitantes que dieron origen a las reseñas de la Ruta Bolivariana (V-02)
    { id: 'rec-ls-bolivariana', visitanteId: 'v-ls', rutaId: 'r-bolivariana', inicio: '2026-10-24T08:30', fin: '2026-10-24T12:10' },
    { id: 'rec-alb-bolivariana', visitanteId: 'v-alb', rutaId: 'r-bolivariana', inicio: '2026-10-18T08:00', fin: '2026-10-18T11:05' },
    { id: 'rec-cem-bolivariana', visitanteId: 'v-cem', rutaId: 'r-bolivariana', inicio: '2026-10-10T08:15', fin: '2026-10-10T11:20' },
];
export const visitas = [
    { id: 'vis-mfr-panteon', visitanteId: 'v-mfr', hitoId: 'panteon-nacional', fecha: '2026-11-01T10:30' },
    { id: 'vis-mfr-catedral', visitanteId: 'v-mfr', hitoId: 'catedral-caracas', fecha: '2026-10-05T10:00' },
    { id: 'vis-mfr-mirador', visitanteId: 'v-mfr', hitoId: 'mirador-teleferico', fecha: '2026-09-20T11:15' },
    { id: 'vis-mfr-plaza', visitanteId: 'v-mfr', hitoId: 'plaza-bolivar-caracas', fecha: '2026-11-02T08:10' },
];
export const estadoRecorrido = (r) => (r.fin ? 'Completado' : 'En curso');
