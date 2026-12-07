/**
 * Registro de pantallas: código, título, rol, requisitos del ERS y ruta.
 * El menú lateral (Menu.jsx) y el encabezado de cada pantalla se generan desde aquí.
 * Para agregar una pantalla: crea su page.jsx en src/app/(panel)/... y agrégala a esta lista.
 */

/** Ruta de cada pantalla en la app de Next.js (src/app/(panel)/...). */
const RUTA_DE = {
    'P-01': '/login',
    'P-02': '/registro',
    'A-01': '/visitantes',
    'V-11': '/perfil',
    'G-01': '/perfil/guia',
    'C-01': '/perfil/comercio',
    'G-02': '/reportes/desempeno-guias',
    'I-08': '/incidencias',
    'I-09': '/incidencias/[id]',
    'V-09': '/incidencias/reportar',
    'V-05': '/recorridos',
    'V-06': '/evaluaciones/nueva',
    'V-13': '/evaluaciones',
    'V-12': '/reportes/hoja-de-ruta',
    'V-01': '/consultas/rutas-por-region',
    'V-03': '/consultas/ficha-hito',
    'I-01': '/territorio',
    'I-02': '/categorias',
    'I-03': '/hitos',
    'I-04': '/hitos/[id]',
    'V-10': '/realidad-aumentada/visor',
    'GC-01': '/experiencias',
    'GC-02': '/credenciales/validar',
    'V-07': '/credenciales/comprar',
    'V-08': '/credenciales',
    'I-11': '/reportes/afluencia',
    'I-07': '/rutas',
    'V-02': '/rutas/[id]',
    'V-04': '/rutas/nueva',
    'C-02': '/reportes/rendimiento-comercial',
    'I-05': '/red-vial',
    'I-06': '/paradas',
    'CRUD-1': '/paradas/ejemplo-crud/lista',
    'CRUD-2': '/paradas/ejemplo-crud/crear',
    'CRUD-3': '/paradas/ejemplo-crud/editar',
    'CRUD-4': '/paradas/ejemplo-crud/eliminar',
    'I-10': '/reportes/infraestructura'
};

/** Enlace del menú cuando la ruta tiene un parámetro ([id]). */
const ENLACE_DE = {
    'I-04': '/hitos/1',
    'I-09': '/incidencias/1?estado=preliminar',
    'V-02': '/rutas/Distrito%2520Capital%7CLibertador%7CCentro%2520Hist%25C3%25B3rico'
};
/* Usuarios conectados por rol (docs/04_arquitectura.md) */
export const USUARIOS = {
    visitante: 'María Fernanda Rodríguez · Visitante',
    guia: 'José Gregorio Pérez · Guía',
    comercio: 'Café Casco Histórico, C.A. · Comercio',
    institucion: 'Fundación Centro Histórico de Caracas · Institución',
    administrador: 'Administrador del sistema',
    acceso: 'Sin sesión',
};
/** Orden de los grupos en el índice. */
export const ORDEN_ROLES = [
    'Acceso',
    'Visitante',
    'Guía',
    'Comercio',
    'Institución',
    'Administrador',
    'Patrón CRUD',
];
/**
 * Actores (rol de la sesión, lib/sesion.js) que ven en el menú las pantallas de cada grupo.
 * El administrador ve también lo que puede usar de los demás grupos. Una pantalla puede
 * cambiar esta lista con `actores` (por ejemplo, las consultas que usa cualquier actor).
 */
const ACTORES_DE_GRUPO = {
    Acceso: [],
    Visitante: ['visitante'],
    Guía: ['guia', 'administrador'],
    Comercio: ['comercio', 'administrador'],
    Institución: ['institucion', 'administrador'],
    Administrador: ['administrador'],
    'Patrón CRUD': ['institucion', 'administrador'],
};
const TODOS = ['visitante', 'guia', 'comercio', 'institucion', 'administrador'];
const def = (d) => ({
    ...d,
    ruta: d.ruta ?? RUTA_DE[d.codigo],
    enlace: d.enlace ?? ENLACE_DE[d.codigo],
    actores: d.actores ?? ACTORES_DE_GRUPO[d.rol],
});
const V = USUARIOS.visitante;
const G = USUARIOS.guia;
const C = USUARIOS.comercio;
const I = USUARIOS.institucion;
export const pantallas = [
    /* Acceso */
    def({ codigo: 'P-01', titulo: 'Inicio de sesión', rol: 'Acceso', requisitos: [], usuario: USUARIOS.acceso, paso: 1 }),
    def({ codigo: 'P-02', titulo: 'Registro de visitante', rol: 'Acceso', requisitos: ['REQ-CRUD-08'], usuario: USUARIOS.acceso, paso: 1 }),
    /* Visitante */
    def({ codigo: 'V-01', titulo: 'Explorar rutas', rol: 'Visitante', requisitos: ['Consulta 2', 'REQ-CON-02'], actores: TODOS, usuario: V, paso: 2 }),
    def({
        codigo: 'V-02',
        titulo: 'Detalle de ruta',
        rol: 'Visitante',
        requisitos: ['REQ-CRUD-06', 'Consulta 3', 'Consulta 4', 'Consulta 6', 'Consulta 7', 'REQ-FVA-01', 'REQ-FVA-03'],
        actores: TODOS, usuario: V,
        paso: 2,
    }),
    def({ codigo: 'V-03', titulo: 'Ficha integral de hito', rol: 'Visitante', requisitos: ['Consulta 1', 'REQ-CON-01'], actores: TODOS, usuario: V, paso: 2 }),
    def({ codigo: 'V-04', titulo: 'Crear / editar ruta dinámica', rol: 'Visitante', requisitos: ['REQ-CRUD-06'], usuario: V, paso: 2 }),
    def({ codigo: 'V-05', titulo: 'Mis recorridos y visitas', rol: 'Visitante', requisitos: ['REQ-CRUD-14'], usuario: V, paso: 2 }),
    def({ codigo: 'V-06', titulo: 'Evaluar experiencia', rol: 'Visitante', requisitos: ['REQ-CRUD-14'], usuario: V, paso: 2 }),
    def({ codigo: 'V-07', titulo: 'Comprar credencial', rol: 'Visitante', requisitos: ['REQ-CRUD-15'], actores: ['visitante', 'administrador'], usuario: V, paso: 3 }),
    def({ codigo: 'V-08', titulo: 'Mis credenciales', rol: 'Visitante', requisitos: ['REQ-CRUD-15'], actores: ['visitante', 'guia', 'comercio', 'administrador'], usuario: V, paso: 3 }),
    def({ codigo: 'V-09', titulo: 'Reportar incidencia', rol: 'Visitante', requisitos: ['REQ-CRUD-13'], actores: ['visitante', 'guia', 'institucion'], usuario: V, paso: 3 }),
    def({ codigo: 'V-10', titulo: 'Visor de realidad aumentada', rol: 'Visitante', requisitos: ['Consulta 5', 'REQ-CON-05'], actores: TODOS, usuario: V, paso: 3, marcoTelefono: true }),
    def({ codigo: 'V-11', titulo: 'Mi perfil', rol: 'Visitante', requisitos: ['REQ-CRUD-08'], actores: ['visitante', 'institucion'], usuario: V, paso: 3 }),
    def({ codigo: 'V-12', titulo: 'Hoja de ruta personalizada', rol: 'Visitante', requisitos: ['REQ-REP-05'], usuario: V, paso: 3 }),
    def({ codigo: 'V-13', titulo: 'Mis evaluaciones', rol: 'Visitante', requisitos: ['REQ-CRUD-14'], usuario: V, paso: 3 }),
    /* Guía */
    def({ codigo: 'G-01', titulo: 'Mi perfil de guía', rol: 'Guía', requisitos: ['REQ-CRUD-09'], actores: ['guia'], usuario: G, paso: 5 }),
    def({ codigo: 'G-02', titulo: 'Reporte de desempeño y contrataciones del guía', rol: 'Guía', requisitos: ['REQ-REP-04'], usuario: G, paso: 5 }),
    def({ codigo: 'GC-01', titulo: 'Experiencias promocionales', rol: 'Guía', usadaPor: 'Guía y Comercio', requisitos: ['REQ-CRUD-12'], enlace: '/experiencias?rol=guia', usuario: G, paso: 5 }),
    def({ codigo: 'GC-02', titulo: 'Validar credencial', rol: 'Guía', usadaPor: 'Guía y Comercio', requisitos: ['Consulta 7', 'REQ-CON-07'], enlace: '/credenciales/validar?rol=guia', usuario: G, paso: 5, marcoTelefono: true }),
    /* Comercio */
    def({ codigo: 'C-01', titulo: 'Mi comercio', rol: 'Comercio', requisitos: ['REQ-CRUD-10'], actores: ['comercio'], usuario: C, paso: 5 }),
    def({ codigo: 'C-02', titulo: 'Reporte de rendimiento comercial', rol: 'Comercio', requisitos: ['REQ-REP-03'], usuario: C, paso: 5 }),
    def({ codigo: 'GC-01', titulo: 'Experiencias promocionales', rol: 'Comercio', usadaPor: 'Guía y Comercio', requisitos: ['REQ-CRUD-12'], enlace: '/experiencias?rol=comercio', usuario: C, paso: 5 }),
    def({ codigo: 'GC-02', titulo: 'Validar credencial', rol: 'Comercio', usadaPor: 'Guía y Comercio', requisitos: ['Consulta 7', 'REQ-CON-07'], enlace: '/credenciales/validar?rol=comercio', usuario: C, paso: 5, marcoTelefono: true }),
    /* Institución */
    def({ codigo: 'I-01', titulo: 'Delimitación territorial', rol: 'Institución', requisitos: ['REQ-CRUD-01'], usuario: I, paso: 4 }),
    def({ codigo: 'I-02', titulo: 'Categorías', rol: 'Institución', requisitos: [], usuario: I, paso: 4 }),
    def({ codigo: 'I-03', titulo: 'Hitos', rol: 'Institución', requisitos: ['REQ-CRUD-03'], usuario: I, paso: 4 }),
    def({ codigo: 'I-04', titulo: 'Formulario de hito', rol: 'Institución', requisitos: ['REQ-CRUD-03', 'REQ-CRUD-04', 'REQ-CRUD-05'], usuario: I, paso: 4 }),
    def({ codigo: 'I-05', titulo: 'Red de vías', rol: 'Institución', requisitos: ['REQ-CRUD-02'], usuario: I, paso: 4 }),
    def({ codigo: 'I-06', titulo: 'Paradas de transporte', rol: 'Institución', requisitos: ['REQ-CRUD-07'], usuario: I, paso: 4 }),
    def({ codigo: 'I-07', titulo: 'Rutas fijas', rol: 'Institución', requisitos: ['REQ-CRUD-06'], usuario: I, paso: 4 }),
    def({ codigo: 'I-08', titulo: 'Bandeja de incidencias', rol: 'Institución', requisitos: ['REQ-CRUD-13'], usuario: I, paso: 5 }),
    def({ codigo: 'I-09', titulo: 'Detalle de incidencia', rol: 'Institución', requisitos: ['REQ-CRUD-13', 'REQ-FVA-02'], usuario: I, paso: 5 }),
    def({ codigo: 'I-10', titulo: 'Reporte de estado de la infraestructura e incidencias', rol: 'Institución', requisitos: ['REQ-REP-01'], usuario: I, paso: 5 }),
    def({ codigo: 'I-11', titulo: 'Reporte de afluencia, calidad y seguridad percibida', rol: 'Institución', requisitos: ['REQ-REP-02'], usuario: I, paso: 5 }),
    /* Administrador */
    def({ codigo: 'A-01', titulo: 'Gestión de actores · Visitantes', rol: 'Administrador', requisitos: ['REQ-CRUD-08'], ruta: '/visitantes', usuario: USUARIOS.administrador, paso: 1 }),
    def({ codigo: 'A-01', titulo: 'Gestión de actores · Guías', rol: 'Administrador', requisitos: ['REQ-CRUD-09'], ruta: '/guias', usuario: USUARIOS.administrador, paso: 1 }),
    def({ codigo: 'A-01', titulo: 'Gestión de actores · Comercios', rol: 'Administrador', requisitos: ['REQ-CRUD-10'], ruta: '/comercios', usuario: USUARIOS.administrador, paso: 1 }),
    def({ codigo: 'A-01', titulo: 'Gestión de actores · Instituciones', rol: 'Administrador', requisitos: ['REQ-CRUD-11'], ruta: '/instituciones', usuario: USUARIOS.administrador, paso: 1 }),
    /* Patrón CRUD (ejemplo: Paradas; usuario de Institución) */
    def({ codigo: 'CRUD-1', titulo: 'Lista', rol: 'Patrón CRUD', requisitos: ['REQ-CRUD-07'], usuario: I, paso: 4 }),
    def({ codigo: 'CRUD-2', titulo: 'Crear', rol: 'Patrón CRUD', requisitos: ['REQ-CRUD-07'], usuario: I, paso: 4 }),
    def({ codigo: 'CRUD-3', titulo: 'Ver / Editar', rol: 'Patrón CRUD', requisitos: ['REQ-CRUD-07'], usuario: I, paso: 4 }),
    def({ codigo: 'CRUD-4', titulo: 'Eliminar', rol: 'Patrón CRUD', requisitos: ['REQ-CRUD-07'], usuario: I, paso: 4 }),
];
/** Grupos propios de cada actor: van primero y con su nombre. */
const GRUPOS_PROPIOS = {
    visitante: ['Visitante'],
    guia: ['Guía'],
    comercio: ['Comercio'],
    institucion: ['Institución', 'Patrón CRUD'],
    administrador: ['Administrador', 'Visitante', 'Guía', 'Comercio', 'Institución', 'Patrón CRUD'],
};
export const GRUPO_COMPARTIDAS = 'Otras pantallas';

/**
 * Menú del actor con sesión: [{ grupo, items }]. Primero sus grupos propios y, al final,
 * "Otras pantallas" con las de otros grupos que también puede usar (consultas, reportar
 * incidencia, etc.). Solo aparecen las pantallas cuyo `actores` incluye al actor.
 */
export function menuDelActor(actor) {
    const puede = (p) => p.actores.includes(actor);
    const propios = GRUPOS_PROPIOS[actor] ?? [];
    const grupos = propios
        .map((grupo) => ({ grupo, items: pantallas.filter((p) => p.rol === grupo && puede(p)) }))
        .filter((g) => g.items.length);
    const otras = pantallas.filter((p) => !propios.includes(p.rol) && puede(p));
    if (otras.length) grupos.push({ grupo: GRUPO_COMPARTIDAS, items: otras });
    return grupos;
}

/**
 * Pantalla que corresponde a una ruta. En GC-01/GC-02 el parámetro ?rol= (por defecto `guia`)
 * decide si se trata de la entrada de Guía o la de Comercio.
 */
export function buscarPantalla(pathname, rolParam) {
    const ruta = pathname.toLowerCase().replace(/\/+$/, '') || '/';
    // Primero las rutas exactas ('/rutas/nueva'), después las de parámetro ('/rutas/[id]').
    const exactas = pantallas.filter((p) => p.ruta === ruta);
    const candidatas = exactas.length ? exactas : pantallas.filter((p) => coincide(p.ruta, ruta));
    if (candidatas.length <= 1)
        return candidatas[0];
    const rol = rolParam === 'comercio' ? 'Comercio' : 'Guía';
    return candidatas.find((p) => p.rol === rol) ?? candidatas[0];
}
/** '/hitos/[id]' coincide con '/hitos/1', '/hitos/nuevo', etc. */
function coincide(patron, ruta) {
    if (!patron.includes('[')) return patron === ruta;
    const re = new RegExp('^' + patron.replace(/\[[^\]]+\]/g, '[^/]+') + '$');
    return re.test(ruta);
}
