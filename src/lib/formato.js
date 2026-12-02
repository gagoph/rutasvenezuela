/** Formato venezolano: decimales con coma, miles con punto, fechas dd/mm/aaaa, horas de 24 h. */
const MENOS = '−'; // − (signo menos tipográfico, como en los datos de ejemplo)
function agruparMiles(entero) {
    return entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
/** 18456789 → "18.456.789"; 4.5 con 1 decimal → "4,5" */
export function numero(valor, decimales = 0) {
    const negativo = valor < 0;
    const [entero, fraccion] = Math.abs(valor).toFixed(decimales).split('.');
    const texto = agruparMiles(entero) + (fraccion ? `,${fraccion}` : '');
    return negativo ? `${MENOS}${texto}` : texto;
}
/** 0.5 → "0,50 Bs."; 1234.5 → "1.234,50 Bs." */
export function bs(valor) {
    return `${numero(valor, 2)} Bs.`;
}
/** Porcentaje entero: 10 → "10 %" */
export function porcentaje(valor) {
    return `${numero(valor, 0)} %`;
}
/** Acepta 'aaaa-mm-dd' o 'aaaa-mm-ddThh:mm'. Devuelve 'dd/mm/aaaa'. */
export function fecha(iso) {
    const [a, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
}
/** Acepta 'hh:mm' o 'aaaa-mm-ddThh:mm'. Devuelve 'hh:mm' (24 h). */
export function hora(valor) {
    return valor.includes('T') ? valor.slice(11, 16) : valor.slice(0, 5);
}
/** 'aaaa-mm-ddThh:mm' → 'dd/mm/aaaa hh:mm' */
export function fechaHora(iso) {
    return `${fecha(iso)} ${hora(iso)}`;
}
/** 1600 → "1.600 m s. n. m." */
export function elevacion(metros) {
    return `${numero(metros, Number.isInteger(metros) ? 0 : 1)} m s. n. m.`;
}
/** Latitud/longitud con 4 decimales: -66.9146 → "−66,9146" */
export function coordenada(valor, decimales = 4) {
    return numero(valor, decimales);
}
/** Metros: 420 → "420 m"; 1500 → "1.500 m" */
export function metros(valor) {
    return `${numero(valor, Number.isInteger(valor) ? 0 : 1)} m`;
}
/** Desnivel con signo explícito: 3 → "+3 m"; −2 → "−2 m"; 0 → "0 m (a nivel)" */
export function desnivel(valor) {
    if (valor === 0)
        return '0 m (a nivel)';
    return `${valor > 0 ? '+' : ''}${numero(valor, Number.isInteger(valor) ? 0 : 1)} m`;
}
