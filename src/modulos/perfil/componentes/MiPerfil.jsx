'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// "Mi perfil" de cada actor: V-11 visitante, G-01 guía, C-01 comercio y el de la institución.
// Reutiliza los formularios de la gestión de actores (A-01) en modo perfil (sin contraseña) y
// guarda en /api/perfil, que toma la llave del actor de la sesión. Debajo: rutas adscritas (guía),
// cambiar contraseña (todos) y dar de baja la cuenta (solo visitante).
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import { llamar } from '@/lib/cliente';
import FormVisitante from '@/modulos/actores/componentes/FormVisitante';
import FormGuia from '@/modulos/actores/componentes/FormGuia';
import FormComercio from '@/modulos/actores/componentes/FormComercio';
import FormInstitucion from '@/modulos/actores/componentes/FormInstitucion';
import AdscripcionesGuia from './AdscripcionesGuia';
import CambiarContrasena from './CambiarContrasena';
import DarDeBaja from './DarDeBaja';
import Seccion from './Seccion';

const FORMULARIO = { visitante: FormVisitante, guia: FormGuia, comercio: FormComercio, institucion: FormInstitucion };

const TITULO = {
  visitante: ['Mis datos', 'El tipo y el número de documento identifican su cuenta y no se pueden cambiar. El correo se usa para avisarle de incidencias en sus reservas.'],
  guia: ['Mis datos de guía', 'El RTN y el código de licencia identifican su cuenta y no se pueden cambiar.'],
  comercio: ['Datos de mi comercio', 'El RIF identifica su cuenta y no se puede cambiar. Los horarios se muestran a los visitantes.'],
  institucion: ['Datos de la institución', 'El RIF institucional identifica su cuenta y no se puede cambiar.'],
};

export default function MiPerfil({ rol }) {
  const router = useRouter();
  const [perfil, setPerfil] = useState(null);
  const [version, setVersion] = useState(0); // vuelve a montar el formulario con lo guardado
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    llamar('/api/perfil').then((r) => {
      if (r.ok) setPerfil(r.datos.perfil);
      else setError(r.error);
    });
  }, []);

  function guardado(_texto, datos) {
    setPerfil(datos.perfil);
    setVersion((v) => v + 1);
    setMensaje('Sus datos se guardaron.');
    router.refresh(); // la barra superior muestra el nombre nuevo
  }

  const Formulario = FORMULARIO[rol];
  const [titulo, descripcion] = TITULO[rol];

  if (error) return <Aviso>{error}</Aviso>;
  if (!perfil) return <p className="text-sm text-gray-500">Cargando…</p>;

  return (
    <div className="max-w-4xl space-y-5">
      <Seccion titulo={titulo} descripcion={descripcion}>
        <Formulario key={version} inicial={perfil} urlRegistro="/api/perfil" perfil
          onGuardado={guardado} />
        <div className="mt-3"><Aviso tipo="ok">{mensaje}</Aviso></div>
      </Seccion>

      {rol === 'guia' && <AdscripcionesGuia />}
      <CambiarContrasena />
      {rol === 'visitante' && <DarDeBaja />}
    </div>
  );
}
