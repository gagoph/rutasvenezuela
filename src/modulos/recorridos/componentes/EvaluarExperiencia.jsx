'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-06 Evaluar experiencia (CRUD-14). Evalúa un recorrido completado (?recorrido=) o una visita
// (?visita=) del visitante de la sesión. Lo evaluado se muestra en solo lectura; la fecha de
// emisión es hoy y el código de reseña lo asigna la base al guardar. No hay casilla de
// "verificado": la verificación es que la evaluación nace de un recorrido completado o de una visita.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Aviso from '@/components/ui/Aviso';
import { CampoSoloLectura } from '@/components/ui/formulario/CampoSoloLectura';
import { estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';
import { conParametros, llamar } from '@/lib/cliente';
import CamposEvaluacion, { faltaEnEvaluacion } from './CamposEvaluacion';
import { fechaCorta } from './formato';

function descripcion(o) {
  if (o.tipo === 'recorrido') {
    return o.fin
      ? `Recorrido de ${o.evaluado} (${o.lugar}), completado el ${fechaCorta(o.fin.slice(0, 10))} a las ${o.fin.slice(11, 16)}`
      : `Recorrido de ${o.evaluado} (${o.lugar}), iniciado el ${fechaCorta(o.inicio)} y todavía en curso`;
  }
  return `Visita a ${o.evaluado} (${o.lugar}) del ${fechaCorta(o.fecha)}`;
}

export default function EvaluarExperiencia({ recorrido, visita }) {
  const [objetivo, setObjetivo] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null);
  const [datos, setDatos] = useState({ calificacion: 0, indice_seguridad: 0, opinion: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [guardada, setGuardada] = useState(null);

  const sinObjetivo = !recorrido && !visita;

  useEffect(() => {
    if (sinObjetivo) return;
    llamar(conParametros('/api/evaluaciones/objetivo', { recorrido, visita }))
      .then((r) => (r.ok ? setObjetivo(r.datos) : setErrorCarga(r.error)));
  }, [recorrido, visita, sinObjetivo]);

  async function enviar(e) {
    e.preventDefault();
    const falta = faltaEnEvaluacion(datos);
    if (falta) return setError(falta);
    setError(null);
    setEnviando(true);
    const r = await llamar('/api/evaluaciones', 'POST', { [objetivo.tipo]: objetivo.clave, ...datos });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    setGuardada(r.datos);
  }

  const volver = (
    <Link href={`/recorridos${objetivo?.tipo === 'visita' || visita ? '?tab=visitas' : ''}`} className={estiloBotonSecundario}>
      Volver a Mis recorridos y visitas
    </Link>
  );

  if (sinObjetivo) {
    return (
      <div className="max-w-3xl space-y-4">
        <Aviso tipo="info">Elige en &quot;Mis recorridos y visitas&quot; el recorrido completado o la visita que quieres evaluar.</Aviso>
        {volver}
      </div>
    );
  }
  if (errorCarga) return <div className="max-w-3xl space-y-4"><Aviso>{errorCarga}</Aviso>{volver}</div>;
  if (!objetivo) return <p className="text-sm text-gray-500">Cargando…</p>;

  if (guardada) {
    return (
      <div className="max-w-3xl space-y-4">
        <Aviso tipo="ok">Reseña N.º {guardada.cod_resena} registrada el {fechaCorta(guardada.emision)}. ¡Gracias por tu evaluación!</Aviso>
        <div className="flex gap-2">
          <Link href="/evaluaciones" className={estiloBoton}>Ver Mis evaluaciones</Link>
          {volver}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="max-w-3xl space-y-5">
      <div className="rounded border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-medium text-gray-700">{objetivo.tipo === 'recorrido' ? 'Recorrido que evalúas' : 'Visita que evalúas'}</p>
        <p className="mt-1 text-gray-900">{descripcion(objetivo)}</p>
      </div>

      {!objetivo.puede_evaluar ? (
        <>
          <Aviso>{objetivo.motivo}</Aviso>
          <div className="flex gap-2">
            {objetivo.cod_resena && <Link href="/evaluaciones" className={estiloBoton}>Ver mi reseña N.º {objetivo.cod_resena}</Link>}
            {volver}
          </div>
        </>
      ) : (
        <>
          <CamposEvaluacion datos={datos} onChange={setDatos} />
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoSoloLectura etiqueta="Fecha de emisión" valor={fechaCorta(objetivo.hoy)}
              ayuda={`Hoy. No puede ser anterior al día ${objetivo.tipo === 'recorrido' ? 'en que terminó el recorrido' : 'de la visita'} (R27).`} />
            <CampoSoloLectura etiqueta="Código de reseña" valor="—" ayuda="Lo asigna el sistema al guardar." />
          </div>
          <Aviso>{error}</Aviso>
          <div className="flex justify-end gap-2">
            {volver}
            <button type="submit" className={estiloBoton} disabled={enviando}>
              {enviando ? 'Guardando…' : 'Registrar evaluación'}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
