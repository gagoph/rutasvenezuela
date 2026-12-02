export const experiencias = [
    {
        id: 'exp-desayuno-bolivariana',
        titulo: 'Desayuno criollo y Ruta Bolivariana',
        fechaActivacion: '2026-11-01',
        fechaVencimiento: '2026-12-31',
        comercioId: 'c-cafe',
        guiaId: 'g-jgp',
        rutaId: 'r-bolivariana',
        precio: 35,
        descuentoPct: 10,
        cupoMin: 4,
        cupoMax: 12,
        codigoPromocional: 'BOLIVAR10',
        incluye: { hitoIds: ['casa-natal-libertador', 'panteon-nacional'], servicioIds: ['s-desayuno'] },
    },
    {
        id: 'exp-pedaleando',
        titulo: 'Pedaleando el Centro Histórico',
        fechaActivacion: '2026-10-15',
        fechaVencimiento: '2027-01-15',
        comercioId: 'c-bici',
        guiaId: 'g-jgp',
        rutaId: 'r-bolivariana',
        precio: 28,
        descuentoPct: 0,
        cupoMin: 2,
        cupoMax: 8,
        incluye: { hitoIds: [], servicioIds: ['s-bici'] },
    },
];
export const experienciaPorId = (id) => {
    const e = experiencias.find((x) => x.id === id);
    if (!e)
        throw new Error(`Experiencia desconocida: ${id}`);
    return e;
};
