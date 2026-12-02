export const vias = [
    { codigo: 'AV-URDANETA', nombre: 'Avenida Urdaneta', tipo: 'Avenida' },
    { codigo: 'AV-BARALT', nombre: 'Avenida Baralt', tipo: 'Avenida' },
    { codigo: 'PTE-LLAGUNO', nombre: 'Puente Llaguno', tipo: 'Puente' },
    { codigo: 'BLV-PANTEON', nombre: 'Bulevar Panteón', tipo: 'Bulevar' },
    { codigo: 'CAM-ANAUCO', nombre: 'Caminería de Anauco', tipo: 'Caminería' },
    { codigo: 'SEND-SABAS-NIEVES', nombre: 'Sendero Sabas Nieves', tipo: 'Sendero' },
    { codigo: 'CALLE-GRADILLAS', nombre: 'Calle Gradillas a Sociedad', tipo: 'Calle' },
];
/** [id, latitud, longitud, elevación]. N-0412 y N-0311 comparten latitud y longitud (puente y avenida de abajo). */
const NODOS = [
    // AV-URDANETA (5 tramos, 6 nodos)
    ['N-0103', 10.5041, -66.915, 917],
    ['N-0104', 10.5047, -66.9147, 917],
    ['N-0105', 10.5053, -66.9144, 918],
    ['N-0106', 10.5059, -66.9141, 921],
    ['N-0107', 10.5066, -66.9137, 922],
    ['N-0108', 10.5072, -66.9134, 923],
    // AV-BARALT (6 tramos, 7 nodos)
    ['N-0307', 10.5028, -66.9178, 913],
    ['N-0308', 10.5039, -66.9174, 914],
    ['N-0309', 10.505, -66.9169, 915],
    ['N-0310', 10.5061, -66.9165, 915],
    ['N-0311', 10.5072, -66.9161, 916],
    ['N-0312', 10.5083, -66.9157, 917],
    ['N-0313', 10.5094, -66.9153, 919],
    // PTE-LLAGUNO (1 tramo)
    ['N-0412', 10.5072, -66.9161, 924],
    ['N-0413', 10.5078, -66.9141, 925],
    // BLV-PANTEON (2 tramos)
    ['N-0501', 10.5121, -66.9134, 938],
    ['N-0502', 10.5131, -66.9131, 942],
    ['N-0503', 10.5139, -66.9128, 945],
    // CAM-ANAUCO (2 tramos)
    ['N-0601', 10.5105, -66.8985, 956],
    ['N-0602', 10.5109, -66.8972, 960],
    ['N-0603', 10.5116, -66.8955, 971],
    // SEND-SABAS-NIEVES (4 tramos)
    ['N-0701', 10.5172, -66.8815, 990],
    ['N-0702', 10.5185, -66.8802, 1040],
    ['N-0703', 10.52, -66.8791, 1105],
    ['N-0704', 10.5214, -66.8778, 1180],
    ['N-0705', 10.5228, -66.8765, 1262],
    // CALLE-GRADILLAS (1 tramo)
    ['N-0801', 10.5058, -66.9133, 919],
    ['N-0802', 10.5062, -66.9122, 920],
];
export const nodos = NODOS.map(([id, latitud, longitud, elevacion]) => ({ id, latitud, longitud, elevacion }));
const A_PIE = 'A pie';
const PUBLICO = 'Transporte público';
const ADAPTADO = 'Vehículo adaptado';
const PARTICULAR = 'Vehículo particular';
const CADENAS = [
    {
        via: 'AV-URDANETA',
        nodos: ['N-0103', 'N-0104', 'N-0105', 'N-0106', 'N-0107', 'N-0108'],
        longitudes: [260, 310, 420, 380, 290],
        superficie: ['Asfalto', 'Asfalto', 'Asfalto con fresado parcial', 'Asfalto', 'Asfalto'],
        modos: [
            [A_PIE, PUBLICO, PARTICULAR],
            [A_PIE, PUBLICO, PARTICULAR],
            [A_PIE, PUBLICO, ADAPTADO],
            [A_PIE, PUBLICO, PARTICULAR],
            [A_PIE, PUBLICO, PARTICULAR],
        ],
    },
    {
        via: 'AV-BARALT',
        nodos: ['N-0307', 'N-0308', 'N-0309', 'N-0310', 'N-0311', 'N-0312', 'N-0313'],
        longitudes: [240, 380, 255, 300, 280, 310],
        superficie: 'Asfalto',
        modos: [A_PIE, PUBLICO, PARTICULAR],
    },
    {
        via: 'PTE-LLAGUNO',
        nodos: ['N-0412', 'N-0413'],
        longitudes: [230],
        superficie: 'Concreto armado',
        modos: [A_PIE, PUBLICO, PARTICULAR],
    },
    {
        via: 'BLV-PANTEON',
        nodos: ['N-0501', 'N-0502', 'N-0503'],
        longitudes: [150, 140],
        superficie: 'Adoquín',
        modos: [A_PIE, ADAPTADO],
    },
    {
        via: 'CAM-ANAUCO',
        nodos: ['N-0601', 'N-0602', 'N-0603'],
        longitudes: [180, 210],
        superficie: 'Piedra y concreto',
        modos: [A_PIE, 'Bicicleta'],
    },
    {
        via: 'SEND-SABAS-NIEVES',
        nodos: ['N-0701', 'N-0702', 'N-0703', 'N-0704', 'N-0705'],
        longitudes: [520, 610, 580, 690],
        superficie: 'Tierra compactada',
        modos: [A_PIE],
    },
    {
        via: 'CALLE-GRADILLAS',
        nodos: ['N-0801', 'N-0802'],
        longitudes: [120],
        superficie: 'Adoquín',
        modos: [A_PIE, ADAPTADO],
    },
];
export const tramos = CADENAS.flatMap((c) => c.longitudes.map((longitudM, i) => {
    const numero = i + 1;
    const id = tramoId(c.via, numero);
    const modos = (Array.isArray(c.modos[0]) ? c.modos[i] : c.modos);
    const tramo = {
        id,
        viaCodigo: c.via,
        numero,
        nodoInicialId: c.nodos[i],
        nodoFinalId: c.nodos[i + 1],
        longitudM,
        estructura: c.via === 'PTE-LLAGUNO' ? 'Puente' : c.via === 'SEND-SABAS-NIEVES' && numero === 3 ? 'Escalinata' : 'A nivel',
        superficie: Array.isArray(c.superficie) ? c.superficie[i] : c.superficie,
        modos,
    };
    if (id === 'AV-URDANETA-T3')
        tramo.cierreTotal = { motivo: 'Cierre total por mantenimiento' };
    return tramo;
}));
export function tramoId(viaCodigo, numero) {
    return `${viaCodigo}-T${numero}`;
}
export const viaPorCodigo = (codigo) => {
    const via = vias.find((v) => v.codigo === codigo);
    if (!via)
        throw new Error(`Vía desconocida: ${codigo}`);
    return via;
};
export const tramoPorId = (id) => {
    const tramo = tramos.find((t) => t.id === id);
    if (!tramo)
        throw new Error(`Tramo desconocido: ${id}`);
    return tramo;
};
export const nodoPorId = (id) => {
    const nodo = nodos.find((n) => n.id === id);
    if (!nodo)
        throw new Error(`Nodo desconocido: ${id}`);
    return nodo;
};
/** Desnivel calculado: elevación del nodo final − la del inicial (nunca se captura). */
export function desnivelTramo(tramo) {
    return nodoPorId(tramo.nodoFinalId).elevacion - nodoPorId(tramo.nodoInicialId).elevacion;
}
/** "AV-URDANETA · Tramo 3" */
export function textoTramo(id) {
    const t = tramoPorId(id);
    return `${t.viaCodigo} · Tramo ${t.numero}`;
}
export const tipoViaDe = (codigo) => viaPorCodigo(codigo).tipo;
