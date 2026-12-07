'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Pestañas de la gestión de actores (A-01). Cada pestaña es su propia ruta, así cada CRUD
// tiene su URL (/visitantes, /guias, /comercios, /instituciones) y su entrada en el menú.
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const PESTANAS = [
  { ruta: '/visitantes', titulo: 'Visitantes' },
  { ruta: '/guias', titulo: 'Guías' },
  { ruta: '/comercios', titulo: 'Comercios' },
  { ruta: '/instituciones', titulo: 'Instituciones' },
];

export default function PestanasActores() {
  const actual = usePathname();
  return (
    <nav aria-label="Tipos de actor" className="flex gap-1 border-b border-gray-200">
      {PESTANAS.map((p) => {
        const activa = actual === p.ruta;
        return (
          <Link key={p.ruta} href={p.ruta} aria-current={activa ? 'page' : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${activa ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
            {p.titulo}
          </Link>
        );
      })}
    </nav>
  );
}
