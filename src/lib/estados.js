/**
 * Única tabla estado → color del chip (docs/02_diseno.md).
 * Todo ChipEstado, fila de tabla o banner que muestre un estado pasa por aquí.
 */
const TABLA = {
    verde: ['disponible', 'activa', 'habilitado', 'canjeado', 'válida'],
    ambar: ['en restauración', 'en mantenimiento', 'preliminar', 'emitido', 'no canjeable ahora', 'medio'],
    rojo: [
        'clausurado temporalmente',
        'fuera de servicio',
        'cierre total',
        'crítico',
        'no válida',
        'requiere prórroga',
    ],
    gris: ['cerrado permanentemente', 'cancelado', 'vencido', 'resuelto', 'resuelta'],
    // Severidad baja: gris azulado propio
    bajo: ['bajo'],
};
/** Estados de recorrido que la tabla del diseño no cubre; se anotan aquí y no en el componente. */
const EXTENSIONES = {
    completado: 'verde',
    'en curso': 'ambar',
    evaluado: 'verde',
    evaluada: 'verde',
    'sin reseña': 'gris',
};
const normalizar = (s) => s.trim().toLowerCase();
const INDICE = new Map();
for (const [variante, estados] of Object.entries(TABLA)) {
    for (const estado of estados)
        INDICE.set(estado, variante);
}
for (const [estado, variante] of Object.entries(EXTENSIONES))
    INDICE.set(estado, variante);
/** Variante de color de un estado. Un estado desconocido cae en gris (nunca en verde por error). */
export function varianteDe(estado) {
    return INDICE.get(normalizar(estado)) ?? 'gris';
}
/** Clases de Tailwind por variante (literales completos para que Tailwind los detecte). */
export const CLASES_CHIP = {
    verde: 'bg-verde-fondo text-verde-texto',
    ambar: 'bg-ambar-fondo text-ambar-texto',
    rojo: 'bg-rojo-fondo text-rojo-texto',
    gris: 'bg-gris-fondo text-gris-texto',
    bajo: 'bg-bajo-fondo text-bajo-texto',
};
export function clasesChip(estado) {
    return CLASES_CHIP[varianteDe(estado)];
}
