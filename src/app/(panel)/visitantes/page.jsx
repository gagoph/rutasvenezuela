'use client';
// Responsable: Héctor Gago (C.I. 31.065.384) — A-01 Gestión de actores · Visitantes (CRUD-08)
import { useState } from 'react';
import { estiloInput } from '@/components/ui/Formulario';
import GestionActor from '@/modulos/actores/componentes/GestionActor';
import FormVisitante, { TIPOS_DOCUMENTO } from '@/modulos/actores/componentes/FormVisitante';

const COLUMNAS = [
  { clave: 'tipo_documento', titulo: 'Documento', render: (f) => `${f.tipo_documento} ${f.num_documento}` },
  { clave: 'nombres', titulo: 'Nombres' },
  { clave: 'apellidos', titulo: 'Apellidos' },
  { clave: 'correo', titulo: 'Correo' },
  { clave: 'pais_origen', titulo: 'País' },
  { clave: 'idioma', titulo: 'Idioma' },
  { clave: 'grupo_sang', titulo: 'Grupo sang.' },
  { clave: 'accesibilidad', titulo: 'Accesibilidad', ordenable: false, render: (f) => (f.accesibilidad ? `${f.accesibilidad} espec.` : '—') },
];

const urlRegistro = (f) => `/api/visitantes/${encodeURIComponent(f.tipo_documento)}/${encodeURIComponent(f.num_documento)}`;

export default function PaginaVisitantes() {
  const [tipo, setTipo] = useState('');
  return (
    <GestionActor
      descripcion="Turistas nacionales y extranjeros registrados en la plataforma (CRUD-08)."
      singular="visitante" urlApi="/api/visitantes" urlRegistro={urlRegistro}
      columnas={COLUMNAS} claveFila={(f) => `${f.tipo_documento}|${f.num_documento}`}
      ordenInicial="apellidos" placeholder="Buscar por documento, nombre, correo, país o idioma…"
      Formulario={FormVisitante} nombreFila={(f) => `${f.nombres} ${f.apellidos} (${f.tipo_documento} ${f.num_documento})`}
      filtros={{ tipo_documento: tipo }}
      Filtros={(
        <select aria-label="Filtrar por tipo de documento" className={`${estiloInput} w-56`} value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos los documentos</option>
          {TIPOS_DOCUMENTO.map((t) => <option key={t}>{t}</option>)}
        </select>
      )}
    />
  );
}
