'use client';
// Responsable: Héctor Gago (C.I. 31.065.384) — A-01 Gestión de actores · Guías y baquianos (CRUD-09)
import GestionActor from '@/modulos/actores/componentes/GestionActor';
import FormGuia from '@/modulos/actores/componentes/FormGuia';

const COLUMNAS = [
  { clave: 'num_rtn', titulo: 'RTN / Licencia', render: (f) => <span>{f.num_rtn}<br /><span className="text-xs text-gray-500">{f.cod_licencia}</span></span> },
  { clave: 'nombres', titulo: 'Nombres' },
  { clave: 'apellidos', titulo: 'Apellidos' },
  { clave: 'zona', titulo: 'Zona' },
  { clave: 'idiomas', titulo: 'Idiomas' },
  { clave: 'especialidades', titulo: 'Especialidades' },
  { clave: 'anos_trayectoria', titulo: 'Años' },
  { clave: 'tarifa_horaria', titulo: 'Tarifa (Bs./h)', render: (f) => Number(f.tarifa_horaria).toFixed(2) },
];

const urlRegistro = (f) => `/api/guias/${encodeURIComponent(f.num_rtn)}/${encodeURIComponent(f.cod_licencia)}`;

export default function PaginaGuias() {
  return (
    <GestionActor
      descripcion="Guías turísticos y baquianos certificados de la comunidad (CRUD-09)."
      singular="guía" urlApi="/api/guias" urlRegistro={urlRegistro}
      columnas={COLUMNAS} claveFila={(f) => `${f.num_rtn}|${f.cod_licencia}`}
      ordenInicial="apellidos" placeholder="Buscar por RTN, licencia, nombre, zona, idioma o especialidad…"
      Formulario={FormGuia} nombreFila={(f) => `${f.nombres} ${f.apellidos} (RTN ${f.num_rtn}, licencia ${f.cod_licencia})`}
    />
  );
}
