'use client';
// Responsable: Héctor Gago (C.I. 31.065.384) — A-01 Gestión de actores · Comercios y aliados (CRUD-10)
import { useEffect, useState } from 'react';
import { estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import GestionActor from '@/modulos/actores/componentes/GestionActor';
import FormComercio from '@/modulos/actores/componentes/FormComercio';

const COLUMNAS = [
  { clave: 'rif', titulo: 'RIF' },
  { clave: 'razon_social', titulo: 'Razón social' },
  { clave: 'categoria_com', titulo: 'Categoría' },
  { clave: 'aforo', titulo: 'Aforo' },
  { clave: 'num_permiso_san', titulo: 'Permiso sanitario' },
  { clave: 'via_nombre', titulo: 'Ubicación', render: (f) => `${f.via_nombre ?? `Vía ${f.cod_via}`} · tramo ${f.num_tramo} · ${Number(f.distancia_inicio)} m` },
  { clave: 'horarios', titulo: 'Horarios', ordenable: false, render: (f) => `${f.horarios} franja(s)` },
];

const urlRegistro = (f) => `/api/comercios/${encodeURIComponent(f.rif)}`;

export default function PaginaComercios() {
  const [categoria, setCategoria] = useState('');
  const [categorias, setCategorias] = useState([]);
  useEffect(() => {
    llamar('/api/comercios/opciones').then((r) => r.ok && setCategorias(r.datos.categorias));
  }, []);

  return (
    <GestionActor
      descripcion="Comercios y aliados que ofrecen servicios a lo largo de las rutas (CRUD-10)."
      singular="comercio" urlApi="/api/comercios" urlRegistro={urlRegistro}
      columnas={COLUMNAS} claveFila={(f) => f.rif}
      ordenInicial="razon_social" placeholder="Buscar por RIF, razón social, categoría, permiso o vía…"
      Formulario={FormComercio} nombreFila={(f) => `${f.razon_social} (${f.rif})`}
      filtros={{ categoria }}
      Filtros={(
        <select aria-label="Filtrar por categoría" className={`${estiloInput} w-56`} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
      )}
    />
  );
}
