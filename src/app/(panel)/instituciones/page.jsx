'use client';
// Responsable: Héctor Gago (C.I. 31.065.384) — A-01 Gestión de actores · Instituciones (CRUD-11)
import { useState } from 'react';
import { estiloInput } from '@/components/ui/Formulario';
import GestionActor from '@/modulos/actores/componentes/GestionActor';
import FormInstitucion, { NIVELES_COMPETENCIA } from '@/modulos/actores/componentes/FormInstitucion';

const COLUMNAS = [
  { clave: 'rif', titulo: 'RIF' },
  { clave: 'denominacion_oficial', titulo: 'Denominación oficial' },
  { clave: 'nivel_competencia', titulo: 'Competencia' },
  { clave: 'nombre_funcionario_enlace', titulo: 'Funcionario enlace' },
  { clave: 'decreto_adscripcion', titulo: 'Decreto de adscripción', ordenable: false },
  { clave: 'incidencias', titulo: 'Incidencias', ordenable: false },
];

const urlRegistro = (f) => `/api/instituciones/${encodeURIComponent(f.rif)}`;

export default function PaginaInstituciones() {
  const [nivel, setNivel] = useState('');
  return (
    <GestionActor
      descripcion="Organismos con competencia sobre el patrimonio y las rutas: reportan, confirman y cierran incidencias (CRUD-11)."
      singular="institución" femenino urlApi="/api/instituciones" urlRegistro={urlRegistro}
      columnas={COLUMNAS} claveFila={(f) => f.rif}
      ordenInicial="denominacion_oficial" placeholder="Buscar por RIF, denominación, funcionario o decreto…"
      Formulario={FormInstitucion} nombreFila={(f) => `${f.denominacion_oficial} (${f.rif})`}
      filtros={{ nivel_competencia: nivel }}
      Filtros={(
        <select aria-label="Filtrar por nivel de competencia" className={`${estiloInput} w-56`} value={nivel} onChange={(e) => setNivel(e.target.value)}>
          <option value="">Todos los niveles</option>
          {NIVELES_COMPETENCIA.map((n) => <option key={n}>{n}</option>)}
        </select>
      )}
    />
  );
}
