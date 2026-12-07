export const estados = [
    { id: 'dc', nombre: 'Distrito Capital' },
    { id: 'merida', nombre: 'Mérida' },
    { id: 'falcon', nombre: 'Falcón' },
    { id: 'miranda', nombre: 'Miranda' },
    { id: 'sucre', nombre: 'Sucre' },
    { id: 'bolivar', nombre: 'Bolívar' },
];
export const municipios = [
    { id: 'dc-libertador', nombre: 'Libertador', estadoId: 'dc' },
    { id: 'merida-libertador', nombre: 'Libertador', estadoId: 'merida' },
    { id: 'falcon-miranda', nombre: 'Miranda', estadoId: 'falcon' },
    { id: 'miranda-brion', nombre: 'Brión', estadoId: 'miranda' },
    { id: 'sucre-arismendi', nombre: 'Arismendi', estadoId: 'sucre' },
    { id: 'bolivar-angostura', nombre: 'Angostura del Orinoco', estadoId: 'bolivar' },
];
export const parroquias = [
    { id: 'dc-catedral', nombre: 'Catedral', municipioId: 'dc-libertador' },
    { id: 'dc-altagracia', nombre: 'Altagracia', municipioId: 'dc-libertador' },
    { id: 'dc-san-bernardino', nombre: 'San Bernardino', municipioId: 'dc-libertador' },
    { id: 'merida-sagrario', nombre: 'El Sagrario', municipioId: 'merida-libertador' },
    { id: 'falcon-santa-ana', nombre: 'Santa Ana', municipioId: 'falcon-miranda' },
    { id: 'miranda-higuerote', nombre: 'Higuerote', municipioId: 'miranda-brion' },
    { id: 'sucre-rio-caribe', nombre: 'Río Caribe', municipioId: 'sucre-arismendi' },
    { id: 'bolivar-catedral', nombre: 'Catedral', municipioId: 'bolivar-angostura' },
];
export const categorias = [
    { id: 'historico', nombre: 'Histórico' },
    { id: 'religioso', nombre: 'Religioso' },
    { id: 'arte-urbano', nombre: 'Arte urbano' },
    { id: 'gastronomico', nombre: 'Gastronómico' },
    { id: 'naturaleza', nombre: 'Naturaleza' },
    { id: 'arquitectura-colonial', nombre: 'Arquitectura colonial' },
];
export function ubicacionTerritorial(parroquiaId) {
    const parroquia = parroquias.find((p) => p.id === parroquiaId);
    if (!parroquia)
        throw new Error(`Parroquia desconocida: ${parroquiaId}`);
    const municipio = municipios.find((m) => m.id === parroquia.municipioId);
    const estado = estados.find((e) => e.id === municipio.estadoId);
    return { parroquia, municipio, estado };
}
/** "Catedral · Libertador, Distrito Capital" */
export function textoTerritorial(parroquiaId) {
    const { parroquia, municipio, estado } = ubicacionTerritorial(parroquiaId);
    return `${parroquia.nombre} · ${municipio.nombre}, ${estado.nombre}`;
}
export const nombreCategoria = (id) => categorias.find((c) => c.id === id)?.nombre ?? id;
