import { hitoPorId } from '@/datos-ejemplo/hitos';
import { ubicacionTerritorial } from '@/datos-ejemplo/territorio';

const hito = (orden, hitoId) => ({ orden, tipo: 'hito', hitoId });
const parada = (orden, paradaCodigo) => ({ orden, tipo: 'parada', paradaCodigo });
export const rutas = [
    {
        id: 'r-bolivariana',
        nombre: 'Ruta Bolivariana del Centro Histórico',
        tipo: 'Fija',
        institucionId: 'i-fchc',
        guiaIds: ['g-jgp', 'g-as'],
        duracionHoras: 3,
        dificultad: 2,
        mejorHora: '08:00',
        categoriaIds: ['historico', 'arquitectura-colonial'],
        calificacion: 4.6,
        seguridad: 3.9,
        itinerario: [
            hito(1, 'plaza-bolivar-caracas'),
            hito(2, 'catedral-caracas'),
            hito(3, 'casa-natal-libertador'),
            parada(4, 'MCA-L1-08'),
            hito(5, 'panteon-nacional'),
        ],
    },
    {
        id: 'r-mi-tarde',
        nombre: 'Mi tarde en el centro',
        tipo: 'Dinámica',
        visitanteId: 'v-mfr',
        duracionHoras: 4,
        dificultad: 3,
        mejorHora: '14:00',
        categoriaIds: ['arte-urbano'],
        calificacion: 4.2,
        seguridad: 3.6,
        itinerario: [
            hito(1, 'plaza-bolivar-caracas'),
            parada(2, 'MCA-L1-08'),
            hito(3, 'quinta-anauco'),
            parada(4, 'TWM-01'),
            hito(5, 'mirador-teleferico'),
        ],
    },
    {
        id: 'r-cacao-sucre',
        nombre: 'Ruta del Cacao',
        tipo: 'Fija',
        institucionId: 'i-ipc',
        guiaIds: [],
        duracionHoras: 5,
        dificultad: 3,
        mejorHora: '07:00',
        categoriaIds: ['gastronomico', 'naturaleza'],
        calificacion: 4.8,
        seguridad: 4.5,
        itinerario: [hito(1, 'hacienda-bukare'), hito(2, 'casa-del-cacao')],
    },
    {
        id: 'r-cacao-miranda',
        nombre: 'Ruta del Cacao',
        tipo: 'Fija',
        institucionId: 'i-ipc',
        guiaIds: [],
        duracionHoras: 4,
        dificultad: 2,
        mejorHora: '08:30',
        categoriaIds: ['gastronomico'],
        calificacion: 4.3,
        seguridad: 4.1,
        itinerario: [hito(1, 'taller-cacao-higuerote'), hito(2, 'malecon-higuerote')],
    },
    {
        id: 'r-coro',
        nombre: 'Coro Colonial',
        tipo: 'Fija',
        institucionId: 'i-ipc',
        guiaIds: [],
        duracionHoras: 2.5,
        dificultad: 1,
        mejorHora: '09:00',
        categoriaIds: ['arquitectura-colonial', 'historico'],
        calificacion: 4.5,
        seguridad: 4.4,
        itinerario: [hito(1, 'catedral-coro'), hito(2, 'ventanas-de-hierro')],
    },
];
export const rutaPorId = (id) => {
    const ruta = rutas.find((r) => r.id === id);
    if (!ruta)
        throw new Error(`Ruta desconocida: ${id}`);
    return ruta;
};
/** Origen = parroquia del hito del paso 1 (de ahí salen municipio y estado de origen). */
export function origenDeRuta(ruta) {
    const primero = ruta.itinerario[0];
    if (primero.tipo !== 'hito')
        throw new Error(`El paso 1 de "${ruta.nombre}" debe ser un hito`);
    return ubicacionTerritorial(hitoPorId(primero.hitoId).parroquiaId);
}
/** "Libertador, Distrito Capital" */
export function textoOrigen(ruta) {
    const { municipio, estado } = origenDeRuta(ruta);
    return `${municipio.nombre}, ${estado.nombre}`;
}
